const express = require('express');
const jwt = require('jsonwebtoken');
const asyncHandler = require('../utils/asyncHandler');
const { verifyFirebaseIdToken } = require('../config/firebaseAuth');

const router = express.Router();

router.post(
  '/jwt',
  asyncHandler(async (req, res) => {
    const { idToken } = req.body || {};
    const decodedFirebase = await verifyFirebaseIdToken(idToken);

    if (!decodedFirebase.email) {
      return res.status(400).json({ message: 'Verified account email is required' });
    }

    const payload = {
      uid: decodedFirebase.uid || decodedFirebase.sub,
      email: decodedFirebase.email.toLowerCase(),
    };

    const token = jwt.sign(payload, process.env.ACCESS_KEY_TOKEN, {
      expiresIn: '7d',
    });

    res.json({ token });
  })
);

module.exports = router;
