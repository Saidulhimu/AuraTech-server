const express = require('express');
const { ObjectId } = require('mongodb');
const { getCollections } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const verifyJWT = require('../middlewares/verifyJWT');
const { attachDbUser, verifyAdmin } = require('../middlewares/verifyRole');
const { registerUserSchema, updateProfileSchema } = require('../validators/schemas');

const router = express.Router();

// Upsert user on registration or social login (protected by JWT so email cannot be spoofed)
router.post(
  '/',
  verifyJWT,
  asyncHandler(async (req, res) => {
    const parsed = registerUserSchema.parse({
      ...req.body,
      email: req.decoded.email,
    });

    const { users } = getCollections();
    const existing = await users.findOne({ email: parsed.email });

    if (existing) {
      return res.json({
        message: 'User already exists',
        user: existing,
        insertedId: null,
      });
    }

    const newUser = {
      name: parsed.name,
      email: parsed.email,
      photoURL: parsed.photoURL || '',
      phone: '',
      address: { street: '', city: '', district: '', postalCode: '' },
      role: parsed.role, // strictly 'buyer' or 'seller' per Zod enum
      status: parsed.role === 'buyer' ? 'approved' : 'pending',
      wishlist: [],
      createdAt: new Date(),
    };

    const result = await users.insertOne(newUser);
    res.status(201).json({ ...result, user: { ...newUser, _id: result.insertedId } });
  })
);

// Get current authenticated user profile
router.get(
  '/me',
  verifyJWT,
  attachDbUser,
  asyncHandler(async (req, res) => {
    res.json(req.dbUser);
  })
);

// Update own profile
router.patch(
  '/profile',
  verifyJWT,
  attachDbUser,
  asyncHandler(async (req, res) => {
    const updates = updateProfileSchema.parse(req.body);
    const { users } = getCollections();

    const result = await users.findOneAndUpdate(
      { _id: req.dbUser._id },
      { $set: { ...updates, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    res.json(result);
  })
);

// Toggle product in wishlist
router.patch(
  '/wishlist',
  verifyJWT,
  attachDbUser,
  asyncHandler(async (req, res) => {
    const { productId } = req.body || {};
    if (!productId || !ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Valid productId is required' });
    }

    const { users } = getCollections();
    const currentWishlist = (req.dbUser.wishlist || []).map((id) => id.toString());
    const exists = currentWishlist.includes(productId);

    const updateOp = exists
      ? { $pull: { wishlist: productId } }
      : { $addToSet: { wishlist: productId } };

    const updated = await users.findOneAndUpdate(
      { _id: req.dbUser._id },
      updateOp,
      { returnDocument: 'after' }
    );

    res.json({
      wishlisted: !exists,
      wishlist: updated.wishlist || [],
    });
  })
);

// Get hydrated wishlist products
router.get(
  '/wishlist/products',
  verifyJWT,
  attachDbUser,
  asyncHandler(async (req, res) => {
    const { products } = getCollections();
    const ids = (req.dbUser.wishlist || [])
      .filter((id) => ObjectId.isValid(id))
      .map((id) => new ObjectId(id));

    if (ids.length === 0) {
      return res.json([]);
    }

    const items = await products.find({ _id: { $in: ids } }).toArray();
    res.json(items);
  })
);

// ADMIN: List all users with optional role/status filter
router.get(
  '/',
  verifyJWT,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { users } = getCollections();
    const query = {};
    if (req.query.role && req.query.role !== 'all') {
      query.role = req.query.role;
    }
    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status;
    }

    const list = await users.find(query).sort({ createdAt: -1 }).toArray();
    res.json(list);
  })
);

// ADMIN: Approve/suspend user or update role
router.patch(
  '/:id/status',
  verifyJWT,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const { status, role } = req.body || {};
    const updateFields = { updatedAt: new Date() };

    if (status) {
      if (!['approved', 'pending', 'suspended'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }
      updateFields.status = status;
    }

    if (role) {
      if (!['buyer', 'seller', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role' });
      }
      updateFields.role = role;
    }

    const { users } = getCollections();
    const updated = await users.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: updateFields },
      { returnDocument: 'after' }
    );

    if (!updated) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(updated);
  })
);

module.exports = router;
