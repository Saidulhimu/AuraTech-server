const express = require('express');
const { ObjectId } = require('mongodb');
const { getCollections, isDBConnected } = require('../config/db');
const { demoProducts, queryDemoProducts } = require('../data/demoCatalog');
const asyncHandler = require('../utils/asyncHandler');
const verifyJWT = require('../middlewares/verifyJWT');
const { verifySeller, verifyAdmin } = require('../middlewares/verifyRole');
const { productSchema, updateProductSchema } = require('../validators/schemas');

const router = express.Router();

// PUBLIC: Browse catalog with search, filter, sort & pagination
router.get(
  '/',
  asyncHandler(async (req, res) => {
    if (!isDBConnected()) {
      return res.json(queryDemoProducts(req.query));
    }

    const { products } = getCollections();
    const {
      search = '',
      category = '',
      brand = '',
      minPrice,
      maxPrice,
      inStock,
      featured,
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const query = {};

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ title: regex }, { brand: regex }, { category: regex }];
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (brand && brand !== 'All') {
      query.brand = brand;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined && minPrice !== '') query.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '') query.price.$lte = Number(maxPrice);
    }

    if (inStock === 'true') {
      query.stock = { $gt: 0 };
    }

    if (featured === 'true') {
      query.isFeatured = true;
    }

    const sortMap = {
      newest: { createdAt: -1 },
      'price-asc': { price: 1 },
      'price-desc': { price: -1 },
      rating: { avgRating: -1, reviewCount: -1 },
      bestselling: { soldCount: -1 },
    };
    const sortOption = sortMap[sort] || sortMap.newest;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [items, total, brands] = await Promise.all([
      products.find(query).sort(sortOption).skip(skip).limit(limitNum).toArray(),
      products.countDocuments(query),
      products.distinct('brand'),
    ]);

    res.json({
      items,
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      brands: brands.filter(Boolean).sort(),
    });
  })
);

// SELLER: Get authenticated seller's own products (must be before /:id)
router.get(
  '/seller/my',
  verifyJWT,
  verifySeller,
  asyncHandler(async (req, res) => {
    const { products } = getCollections();
    const query = req.dbUser.role === 'admin' ? {} : { sellerEmail: req.dbUser.email };
    const items = await products.find(query).sort({ createdAt: -1 }).toArray();
    res.json(items);
  })
);

// PUBLIC: Single product details
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!isDBConnected()) {
      const demo = demoProducts.find((p) => p._id === id);
      if (!demo) {
        return res.status(404).json({ message: 'Product not found' });
      }
      const related = demoProducts
        .filter((p) => p.category === demo.category && p._id !== demo._id)
        .slice(0, 4);
      return res.json({ product: demo, related, source: 'demo-preview' });
    }

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const { products } = getCollections();
    const product = await products.findOne({ _id: new ObjectId(id) });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const related = await products
      .find({ category: product.category, _id: { $ne: product._id } })
      .limit(4)
      .toArray();

    res.json({ product, related });
  })
);

// SELLER: Create product (sellerEmail enforced from verified JWT)
router.post(
  '/',
  verifyJWT,
  verifySeller,
  asyncHandler(async (req, res) => {
    const validated = productSchema.parse(req.body);
    const { products } = getCollections();

    const doc = {
      ...validated,
      images:
        validated.images && validated.images.length > 0
          ? validated.images
          : [validated.imageUrl],
      specs: validated.specs || {},
      warranty: validated.warranty || '1 Year Official Warranty',
      sellerEmail: req.dbUser.email,
      sellerName: req.dbUser.name,
      isFeatured: false,
      avgRating: 0,
      reviewCount: 0,
      soldCount: 0,
      createdAt: new Date(),
    };

    const result = await products.insertOne(doc);
    res.status(201).json({ ...result, product: { ...doc, _id: result.insertedId } });
  })
);

// SELLER / ADMIN: Update own product
router.patch(
  '/:id',
  verifyJWT,
  verifySeller,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const updates = updateProductSchema.parse(req.body);
    const { products } = getCollections();
    const existing = await products.findOne({ _id: new ObjectId(id) });

    if (!existing) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (req.dbUser.role !== 'admin' && existing.sellerEmail !== req.dbUser.email) {
      return res.status(403).json({ message: 'You can only update your own products' });
    }

    const updated = await products.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...updates, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    res.json(updated);
  })
);

// SELLER / ADMIN: Delete own product
router.delete(
  '/:id',
  verifyJWT,
  verifySeller,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const { products } = getCollections();
    const existing = await products.findOne({ _id: new ObjectId(id) });

    if (!existing) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (req.dbUser.role !== 'admin' && existing.sellerEmail !== req.dbUser.email) {
      return res.status(403).json({ message: 'You can only delete your own products' });
    }

    const result = await products.deleteOne({ _id: new ObjectId(id) });
    res.json(result);
  })
);

// ADMIN: Toggle featured status
router.patch(
  '/:id/featured',
  verifyJWT,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const { isFeatured } = req.body || {};
    const { products } = getCollections();
    const updated = await products.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { isFeatured: Boolean(isFeatured), updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(updated);
  })
);

module.exports = router;
