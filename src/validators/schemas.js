const { z } = require('zod');

const CATEGORIES = [
  'Smartphones',
  'Laptops',
  'Audio',
  'Wearables',
  'Accessories',
  'Power & Charging',
];

const registerUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  photoURL: z.string().url().optional().or(z.literal('')),
  role: z.enum(['buyer', 'seller']).default('buyer'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  photoURL: z.string().url().optional().or(z.literal('')),
  phone: z.string().trim().max(25).optional(),
  address: z
    .object({
      street: z.string().trim().max(200).optional(),
      city: z.string().trim().max(80).optional(),
      district: z.string().trim().max(80).optional(),
      postalCode: z.string().trim().max(20).optional(),
    })
    .optional(),
});

const productSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  brand: z.string().trim().min(1, 'Brand is required').max(60),
  category: z.enum(CATEGORIES),
  price: z.coerce.number().positive('Price must be greater than 0').max(10000000),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative').max(100000),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(3000),
  imageUrl: z.string().url('Valid image URL is required'),
  images: z.array(z.string().url()).max(5).optional(),
  specs: z.record(z.string().trim().max(60), z.string().trim().max(150)).optional(),
  warranty: z.string().trim().max(80).optional(),
});

const updateProductSchema = productSchema.partial();

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().min(1).max(50),
      })
    )
    .min(1, 'Order must contain at least 1 item'),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(6).max(25),
    district: z.string().trim().min(2).max(80),
    street: z.string().trim().min(4).max(250),
  }),
  paymentMethod: z.enum(['stripe', 'cod']),
  paymentIntentId: z.string().trim().optional(),
  couponCode: z.string().trim().max(30).optional(),
});

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Review must be at least 5 characters').max(800),
});

const couponSchema = z.object({
  code: z.string().trim().min(3).max(24).toUpperCase(),
  discountPercent: z.coerce.number().min(1).max(80),
  maxDiscount: z.coerce.number().min(0).max(100000).default(5000),
  minOrderAmount: z.coerce.number().min(0).max(1000000).default(0),
  expiresAt: z.string().datetime().optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(10).max(2000),
});

module.exports = {
  CATEGORIES,
  registerUserSchema,
  updateProfileSchema,
  productSchema,
  updateProductSchema,
  createOrderSchema,
  reviewSchema,
  couponSchema,
  contactSchema,
};
