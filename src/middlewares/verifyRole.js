const { getCollections } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

const attachDbUser = asyncHandler(async (req, res, next) => {
  const email = req.decoded?.email;
  if (!email) {
    return res.status(401).json({ message: 'Authenticated email missing' });
  }
  const { users } = getCollections();
  const dbUser = await users.findOne({ email });
  if (!dbUser) {
    return res.status(403).json({ message: 'User profile not found' });
  }
  if (dbUser.status === 'suspended') {
    return res.status(403).json({ message: 'Account is suspended. Contact support.' });
  }
  req.dbUser = dbUser;
  next();
});

const verifySeller = [
  attachDbUser,
  (req, res, next) => {
    const { role, status } = req.dbUser;
    if (role === 'admin') {
      return next();
    }
    if (role !== 'seller') {
      return res.status(403).json({ message: 'Access denied. Seller privileges required.' });
    }
    if (status !== 'approved') {
      return res.status(403).json({
        message: 'Your seller account is pending admin approval.',
      });
    }
    next();
  },
];

const verifyAdmin = [
  attachDbUser,
  (req, res, next) => {
    if (req.dbUser.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
    next();
  },
];

module.exports = { attachDbUser, verifySeller, verifyAdmin };
