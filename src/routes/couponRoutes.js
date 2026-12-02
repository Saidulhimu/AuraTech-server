const express = require('express');
const { ObjectId } = require('mongodb');
const { getCollections } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const verifyJWT = require('../middlewares/verifyJWT');
const { verifyAdmin } = require('../middlewares/verifyRole');
const { couponSchema } = require('../validators/schemas');

const router = express.Router();

// AUTHENTICATED: Validate coupon during checkout
router.post(
  '/validate',
  verifyJWT,
  asyncHandler(async (req, res) => {
    const { code, subtotal = 0 } = req.body || {};
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ message: 'Coupon code is required' });
    }

    const { coupons } = getCollections();
    const coupon = await coupons.findOne({
      code: code.trim().toUpperCase(),
      isActive: true,
    });

    if (!coupon) {
      return res.status(404).json({ message: 'Invalid or inactive coupon code' });
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return res.status(400).json({ message: 'This coupon has expired' });
    }
    if (Number(subtotal) < Number(coupon.minOrderAmount || 0)) {
      return res.status(400).json({
        message: `Minimum order of ৳${Number(coupon.minOrderAmount).toLocaleString()} required`,
      });
    }

    const rawDiscount = Math.round((Number(subtotal) * Number(coupon.discountPercent)) / 100);
    const discountAmount = coupon.maxDiscount
      ? Math.min(rawDiscount, Number(coupon.maxDiscount))
      : rawDiscount;

    res.json({
      code: coupon.code,
      discountPercent: coupon.discountPercent,
      discountAmount,
    });
  })
);

// ADMIN: List coupons
router.get(
  '/',
  verifyJWT,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { coupons } = getCollections();
    const list = await coupons.find({}).sort({ createdAt: -1 }).toArray();
    res.json(list);
  })
);

// ADMIN: Create coupon
router.post(
  '/',
  verifyJWT,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const parsed = couponSchema.parse(req.body);
    const { coupons } = getCollections();

    const existing = await coupons.findOne({ code: parsed.code });
    if (existing) {
      return res.status(409).json({ message: 'Coupon code already exists' });
    }

    const doc = {
      ...parsed,
      expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
      usedCount: 0,
      createdAt: new Date(),
    };

    const result = await coupons.insertOne(doc);
    res.status(201).json({ ...doc, _id: result.insertedId });
  })
);

// ADMIN: Toggle coupon active state
router.patch(
  '/:id',
  verifyJWT,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid coupon ID' });
    }
    const { coupons } = getCollections();
    const updated = await coupons.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { isActive: Boolean(req.body?.isActive) } },
      { returnDocument: 'after' }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Coupon not found' });
    }
    res.json(updated);
  })
);

// ADMIN: Delete coupon
router.delete(
  '/:id',
  verifyJWT,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid coupon ID' });
    }
    const { coupons } = getCollections();
    const result = await coupons.deleteOne({ _id: new ObjectId(id) });
    res.json(result);
  })
);

module.exports = router;
