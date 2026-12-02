const test = require('node:test');
const assert = require('node:assert/strict');
const { ObjectId } = require('mongodb');
const { calculateOrderPricing } = require('../src/utils/orderPricing');
const { registerUserSchema, productSchema } = require('../src/validators/schemas');

test('registerUserSchema rejects admin role escalation', () => {
  const result = registerUserSchema.safeParse({
    name: 'Test User',
    email: 'test@example.com',
    role: 'admin',
  });
  assert.equal(result.success, false);
});

test('productSchema rejects negative price or invalid category', () => {
  const result = productSchema.safeParse({
    title: 'Keyboard',
    brand: 'Keychron',
    category: 'InvalidCat',
    price: -100,
    stock: 5,
    description: 'Mechanical keyboard description text',
    imageUrl: 'https://example.com/img.jpg',
  });
  assert.equal(result.success, false);
});

test('calculateOrderPricing computes server-side subtotal, coupon discount, and free shipping', async () => {
  const prodId = new ObjectId();
  const mockCollections = {
    products: {
      find: () => ({
        toArray: async () => [
          {
            _id: prodId,
            title: 'Sony WH-1000XM5',
            brand: 'Sony',
            price: 30000,
            stock: 10,
            imageUrl: 'https://example.com/sony.jpg',
            sellerEmail: 'seller@auratech.com',
          },
        ],
      }),
    },
    coupons: {
      findOne: async ({ code }) =>
        code === 'AURA10'
          ? {
              code: 'AURA10',
              discountPercent: 10,
              maxDiscount: 2000,
              minOrderAmount: 5000,
              isActive: true,
            }
          : null,
    },
  };

  const pricing = await calculateOrderPricing({
    items: [{ productId: prodId.toString(), quantity: 1 }],
    couponCode: 'aura10',
    collections: mockCollections,
  });

  assert.equal(pricing.subtotal, 30000);
  assert.equal(pricing.discountAmount, 2000); // capped at maxDiscount
  assert.equal(pricing.shippingFee, 0); // >= 15000 free shipping
  assert.equal(pricing.totalAmount, 28000);
});
