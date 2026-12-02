const express = require('express');
const crypto = require('crypto');
const { ObjectId } = require('mongodb');
const Stripe = require('stripe');
const { getCollections } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const verifyJWT = require('../middlewares/verifyJWT');
const { attachDbUser, verifySeller, verifyAdmin } = require('../middlewares/verifyRole');
const { createOrderSchema } = require('../validators/schemas');
const { calculateOrderPricing } = require('../utils/orderPricing');

const router = express.Router();

const ALLOWED_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AT-${datePart}-${randPart}`;
}

// BUYER: Place order (server-side pricing, Stripe verification & atomic stock decrement)
router.post(
  '/',
  verifyJWT,
  attachDbUser,
  asyncHandler(async (req, res) => {
    const parsed = createOrderSchema.parse(req.body);
    const collections = getCollections();
    const { products, orders, coupons } = collections;

    const pricing = await calculateOrderPricing({
      items: parsed.items,
      couponCode: parsed.couponCode,
      collections,
    });

    let paymentStatus = 'unpaid';
    if (parsed.paymentMethod === 'stripe') {
      if (!parsed.paymentIntentId) {
        return res.status(400).json({ message: 'Stripe paymentIntentId is required' });
      }
      if (!process.env.STRIPE_SECRET_KEY) {
        return res.status(503).json({ message: 'Stripe is not configured on the server' });
      }

      const duplicate = await orders.findOne({ paymentIntentId: parsed.paymentIntentId });
      if (duplicate) {
        return res.status(409).json({ message: 'Order already created for this payment' });
      }

      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      const intent = await stripe.paymentIntents.retrieve(parsed.paymentIntentId);
      const expectedAmount = Math.round(pricing.totalAmount * 100);

      if (intent.status !== 'succeeded' || intent.amount !== expectedAmount) {
        return res.status(400).json({
          message: 'Payment verification failed or amount mismatch',
        });
      }
      paymentStatus = 'paid';
    }

    // Atomic per-item stock reservation with rollback if any subsequent item runs out
    const decremented = [];
    try {
      for (const item of pricing.normalizedItems) {
        const updatedProduct = await products.findOneAndUpdate(
          { _id: new ObjectId(item.productId), stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity, soldCount: item.quantity } },
          { returnDocument: 'after' }
        );
        if (!updatedProduct) {
          const err = new Error(`"${item.title}" just went out of stock`);
          err.statusCode = 409;
          throw err;
        }
        decremented.push(item);
      }
    } catch (err) {
      await Promise.all(
        decremented.map((item) =>
          products.updateOne(
            { _id: new ObjectId(item.productId) },
            { $inc: { stock: item.quantity, soldCount: -item.quantity } }
          )
        )
      );
      throw err;
    }

    if (pricing.appliedCoupon) {
      await coupons.updateOne(
        { code: pricing.appliedCoupon },
        { $inc: { usedCount: 1 } }
      );
    }

    const orderDoc = {
      orderNumber: generateOrderNumber(),
      buyerEmail: req.dbUser.email,
      buyerName: req.dbUser.name,
      items: pricing.normalizedItems,
      shippingAddress: parsed.shippingAddress,
      paymentMethod: parsed.paymentMethod,
      paymentStatus,
      paymentIntentId: parsed.paymentIntentId || null,
      couponCode: pricing.appliedCoupon,
      discountAmount: pricing.discountAmount,
      shippingFee: pricing.shippingFee,
      subtotal: pricing.subtotal,
      totalAmount: pricing.totalAmount,
      status: parsed.paymentMethod === 'stripe' ? 'confirmed' : 'pending',
      createdAt: new Date(),
    };

    const result = await orders.insertOne(orderDoc);
    res.status(201).json({ ...orderDoc, _id: result.insertedId });
  })
);

// BUYER: Get own orders
router.get(
  '/my',
  verifyJWT,
  attachDbUser,
  asyncHandler(async (req, res) => {
    const { orders } = getCollections();
    const list = await orders
      .find({ buyerEmail: req.dbUser.email })
      .sort({ createdAt: -1 })
      .toArray();
    res.json(list);
  })
);

// SELLER: Get orders containing seller's items
router.get(
  '/seller',
  verifyJWT,
  verifySeller,
  asyncHandler(async (req, res) => {
    const { orders } = getCollections();
    const query =
      req.dbUser.role === 'admin' ? {} : { 'items.sellerEmail': req.dbUser.email };
    const list = await orders.find(query).sort({ createdAt: -1 }).toArray();
    res.json(list);
  })
);

// ADMIN: Get all orders + basic metrics
router.get(
  '/admin/all',
  verifyJWT,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { orders } = getCollections();
    const list = await orders.find({}).sort({ createdAt: -1 }).toArray();
    res.json(list);
  })
);

// UPDATE ORDER STATUS (Buyer can cancel pending; Seller/Admin can advance)
router.patch(
  '/:id/status',
  verifyJWT,
  attachDbUser,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const { orders, products } = getCollections();
    const order = await orders.findOne({ _id: new ObjectId(id) });
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const { role, email } = req.dbUser;
    const isOrderSeller = order.items.some((item) => item.sellerEmail === email);
    const isOrderBuyer = order.buyerEmail === email;

    if (role === 'admin') {
      // allowed
    } else if (role === 'seller' && isOrderSeller) {
      if (!['confirmed', 'shipped', 'delivered', 'cancelled'].includes(status)) {
        return res.status(403).json({ message: 'Unauthorized status transition' });
      }
    } else if (isOrderBuyer && status === 'cancelled' && order.status === 'pending') {
      // buyer allowed to cancel pending order
    } else {
      return res.status(403).json({ message: 'You are not authorized to update this order' });
    }

    // Restore stock if cancelling a non-cancelled order
    if (status === 'cancelled' && order.status !== 'cancelled') {
      await Promise.all(
        order.items.map((item) =>
          products.updateOne(
            { _id: new ObjectId(item.productId) },
            { $inc: { stock: item.quantity, soldCount: -item.quantity } }
          )
        )
      );
    }

    const updateDoc = { status, updatedAt: new Date() };
    if (status === 'delivered' && order.paymentMethod === 'cod') {
      updateDoc.paymentStatus = 'paid';
    }

    const updated = await orders.findOneAndUpdate(
      { _id: order._id },
      { $set: updateDoc },
      { returnDocument: 'after' }
    );

    res.json(updated);
  })
);

module.exports = router;
