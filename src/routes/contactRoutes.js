const express = require('express');
const { getCollections } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const verifyJWT = require('../middlewares/verifyJWT');
const { verifyAdmin } = require('../middlewares/verifyRole');
const { contactSchema } = require('../validators/schemas');

const router = express.Router();

// PUBLIC: Submit support inquiry
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = contactSchema.parse(req.body);
    const { inquiries } = getCollections();

    const doc = {
      ...parsed,
      status: 'open',
      createdAt: new Date(),
    };

    const result = await inquiries.insertOne(doc);
    res.status(201).json({ message: 'Inquiry submitted successfully', id: result.insertedId });
  })
);

// ADMIN: List support inquiries
router.get(
  '/',
  verifyJWT,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { inquiries } = getCollections();
    const list = await inquiries.find({}).sort({ createdAt: -1 }).toArray();
    res.json(list);
  })
);

module.exports = router;
