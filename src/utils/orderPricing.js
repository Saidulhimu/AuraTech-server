const { ObjectId } = require('mongodb');

const SHIPPING_FLAT_BDT = 120;
const FREE_SHIPPING_THRESHOLD = 15000;

/**
 * Computes authoritative order items, subtotal, coupon discount, shipping fee,
 * and final total strictly from MongoDB product & coupon documents.
 */
async function calculateOrderPricing({ items, couponCode, collections }) {
  const { products, coupons } = collections;

  const objectIds = items.map((item) => {
    if (!ObjectId.isValid(item.productId)) {
      const err = new Error(`Invalid product ID: ${item.productId}`);
      err.statusCode = 400;
      throw err;
    }
    return new ObjectId(item.productId);
  });

  const dbProducts = await products.find({ _id: { $in: objectIds } }).toArray();
  const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

  let subtotal = 0;
  const normalizedItems = [];

  for (const reqItem of items) {
    const product = productMap.get(reqItem.productId);
    if (!product) {
      const err = new Error(`Product not found: ${reqItem.productId}`);
      err.statusCode = 404;
      throw err;
    }
    if (product.stock < reqItem.quantity) {
      const err = new Error(
        `Insufficient stock for "${product.title}". Available: ${product.stock}`
      );
      err.statusCode = 400;
      throw err;
    }

    const lineTotal = Number(product.price) * reqItem.quantity;
    subtotal += lineTotal;

    normalizedItems.push({
      productId: product._id.toString(),
      title: product.title,
      brand: product.brand,
      price: Number(product.price),
      quantity: reqItem.quantity,
      imageUrl: product.imageUrl,
      sellerEmail: product.sellerEmail,
    });
  }

  let discountAmount = 0;
  let appliedCoupon = null;

  if (couponCode && couponCode.trim()) {
    const cleanCode = couponCode.trim().toUpperCase();
    const coupon = await coupons.findOne({ code: cleanCode, isActive: true });
    if (!coupon) {
      const err = new Error('Invalid or inactive coupon code');
      err.statusCode = 400;
      throw err;
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      const err = new Error('This coupon code has expired');
      err.statusCode = 400;
      throw err;
    }
    if (subtotal < Number(coupon.minOrderAmount || 0)) {
      const err = new Error(
        `Minimum order of ৳${Number(coupon.minOrderAmount).toLocaleString()} required for this coupon`
      );
      err.statusCode = 400;
      throw err;
    }

    const rawDiscount = Math.round((subtotal * Number(coupon.discountPercent)) / 100);
    discountAmount = coupon.maxDiscount
      ? Math.min(rawDiscount, Number(coupon.maxDiscount))
      : rawDiscount;
    appliedCoupon = cleanCode;
  }

  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT_BDT;
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

  return {
    normalizedItems,
    subtotal,
    discountAmount,
    appliedCoupon,
    shippingFee,
    totalAmount,
  };
}

module.exports = {
  SHIPPING_FLAT_BDT,
  FREE_SHIPPING_THRESHOLD,
  calculateOrderPricing,
};
