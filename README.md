# AuraTech Server

Modular Express 5 + MongoDB REST API for the AuraTech multi-vendor electronics e-commerce platform.

## Features
- **Firebase ID Token -> JWT Exchange** (`POST /api/auth/jwt`) using `firebase-admin` or Google x509 certificate verification
- **Role-Based Access Control:** `Buyer`, `Seller` (requires admin approval), and `Admin`
- **Zod Input Validation** & **Helmet + CORS + Express Rate Limit**
- **Server-Side Pricing & Atomic Stock Management** (`$inc` with rollback on multi-item conflicts)
- **Stripe PaymentIntent Verification** & Cash on Delivery orders
- **Verified-Purchase Reviews**, **Coupons**, **Wishlist**, & **Contact Inquiries**

## Quick Start
1. Copy `.env.example` to `.env` and fill in MongoDB, JWT secret, Firebase Project ID / Service Account, and Stripe Secret Key.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run unit tests:
   ```bash
   npm test
   ```
4. Start development server:
   ```bash
   npm run dev
   ```
