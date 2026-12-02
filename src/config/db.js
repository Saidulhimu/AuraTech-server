const { MongoClient, ServerApiVersion } = require('mongodb');

let client;
let db;
let collections = {};

function buildMongoUri() {
  if (process.env.MONGODB_URI) {
    return process.env.MONGODB_URI;
  }
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;
  const host = process.env.DB_HOST || 'cluster0.dcdhdqy.mongodb.net';
  if (!user || !password) {
    throw new Error('Missing MONGODB_URI or DB_USER/DB_PASSWORD in environment variables');
  }
  return `mongodb+srv://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}/?retryWrites=true&w=majority&appName=AuraTech`;
}

async function connectDB() {
  if (db) {
    return { client, db, collections };
  }

  const uri = buildMongoUri();
  client = new MongoClient(uri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  });

  await client.connect();
  const dbName = process.env.DB_NAME || 'auratech';
  db = client.db(dbName);

  collections = {
    users: db.collection('users'),
    products: db.collection('products'),
    orders: db.collection('orders'),
    reviews: db.collection('reviews'),
    coupons: db.collection('coupons'),
    inquiries: db.collection('inquiries'),
  };

  await ensureIndexes(collections);
  console.log(`MongoDB connected to database "${dbName}"`);
  return { client, db, collections };
}

async function ensureIndexes(cols) {
  await Promise.all([
    cols.users.createIndex({ email: 1 }, { unique: true }),
    cols.products.createIndex({ sellerEmail: 1 }),
    cols.products.createIndex({ category: 1, price: 1 }),
    cols.products.createIndex({ isFeatured: 1, createdAt: -1 }),
    cols.orders.createIndex({ orderNumber: 1 }, { unique: true }),
    cols.orders.createIndex({ buyerEmail: 1, createdAt: -1 }),
    cols.orders.createIndex({ 'items.sellerEmail': 1, createdAt: -1 }),
    cols.reviews.createIndex({ productId: 1, createdAt: -1 }),
    cols.reviews.createIndex({ productId: 1, buyerEmail: 1 }, { unique: true }),
    cols.coupons.createIndex({ code: 1 }, { unique: true }),
  ]);
}

function isDBConnected() {
  return Boolean(db);
}

function getCollections() {
  if (!db) {
    const err = new Error(
      'Database is not connected. Configure MONGODB_URI in AuraTech-server/.env'
    );
    err.statusCode = 503;
    throw err;
  }
  return collections;
}

module.exports = { connectDB, getCollections, isDBConnected };
