const express = require('express');
const { ObjectId } = require('mongodb');
const { getCollections, isDBConnected } = require('../config/db');
const { demoReviews } = require('../data/demoCatalog');
const asyncHandler = require('../utils/asyncHandler');
const verifyJWT = require('../middlewares/verifyJWT');
const { attachDbUser } = require('../middlewares/verifyRole');
const { reviewSchema } = require('../validators/schemas');

const router = express.Router();

// PUBLIC: Reviews for a product
router.get(
  '/product/:productId',
  asyncHandler(async (req, res) => {
    if (!isDBConnected()) {
      return res.json(
        demoReviews.filter((r) => r.productId === req.params.productId)
      );
    }

    const { reviews } = getCollections();
    const list = await reviews
      .find({ productId: req.params.productId })
      .sort({ createdAt: -1 })
      .toArray();
    res.json(list);
  })
);

// PUBLIC: Recent top reviews for storefront home
router.get(
  '/featured',
  asyncHandler(async (req, res) => {
    if (!isDBConnected()) {
      return res.json(demoReviews);
    }

    const { reviews } = getCollections();
    const list = await reviews
      .find({ rating: { $gte: 4 } })
      .sort({ createdAt: -1 })
      .limit(4)
      .toArray();
    res.json(list);
  })
);

// BUYER: Submit verified purchase review (requires delivered order containing the product)
router.post(
  '/',
  verifyJWT,
  attachDbUser,
  asyncHandler(async (req, res) => {
    const parsed = reviewSchema.parse(req.body);
    if (!ObjectId.isValid(parsed.productId)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const { orders, reviews, products } = getCollections();
    const product = await products.findOne({ _id: new ObjectId(parsed.productId) });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const deliveredOrder = await orders.findOne({
      buyerEmail: req.dbUser.email,
      status: 'delivered',
      'items.productId': parsed.productId,
    });

    if (!deliveredOrder) {
      return res.status(403).json({
        message: 'Only verified buyers with a delivered order can review this product',
      });
    }

    const existingReview = await reviews.findOne({
      productId: parsed.productId,
      buyerEmail: req.dbUser.email,
    });
    if (existingReview) {
      return res.status(409).json({ message: 'You have already reviewed this product' });
    }

    const reviewDoc = {
      productId: parsed.productId,
      productTitle: product.title,
      buyerEmail: req.dbUser.email,
      buyerName: req.dbUser.name,
      buyerPhoto: req.dbUser.photoURL || '',
      rating: parsed.rating,
      comment: parsed.comment,
      verifiedPurchase: true,
      createdAt: new Date(),
    };

    const result = await reviews.insertOne(reviewDoc);

    // Recalculate product rating stats
    const stats = await reviews
      .aggregate([
        { $match: { productId: parsed.productId } },
        {
          $group: {
            _id: '$productId',
            avgRating: { $avg: '$rating' },
            reviewCount: { $sum: 1 },
          },
        },
      ])
      .toArray();

    if (stats[0]) {
      await products.updateOne(
        { _id: product._id },
        {
          $set: {
            avgRating: Number(stats[0].avgRating.toFixed(1)),
            reviewCount: stats[0].reviewCount,
          },
        }
      );
    }

    res.status(201).json({ ...reviewDoc, _id: result.insertedId });
  })
);

module.exports = router;
