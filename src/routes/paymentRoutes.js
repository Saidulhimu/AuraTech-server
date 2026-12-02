const express = require('express');
const Stripe = require('stripe');
const { getCollections } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const verifyJWT = require('../middlewares/verifyJWT');
const { attachDbUser } = require('../middlewares/verifyRole');
const { calculateOrderPricing } = require('../utils/orderPricing');

const router = express.Router();

function getStripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) {
    const err = new Error('Stripe is not configured on the server (missing STRIPE_SECRET_KEY)');
    err.statusCode = 503;
    throw err;
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

router.post(
  '/create-payment-intent',
  verifyJWT,
  attachDbUser,
  asyncHandler(async (req, res) => {
    const { items = [], couponCode } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Cart items are required' });
    }

    const collections = getCollections();
    const pricing = await calculateOrderPricing({ items, couponCode, collections });

    // Stripe requires smallest currency unit (paisa for BDT) and minimum ~50 cents equivalent
    const amountInSmallestUnit = Math.round(pricing.totalAmount * 100);
    if (amountInSmallestUnit < 10000) {
      return res.status(400).json({
        message: 'Minimum order total for card payment is ৳100',
      });
    }

    const stripe = getStripeClient();
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInSmallestUnit,
      currency: 'bdt',
      automatic_payment_methods: { enabled: true },
      metadata: {
        buyerEmail: req.dbUser.email,
        couponCode: pricing.appliedCoupon || '',
      },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      pricing,
    });
  })
);

module.exports = router;
