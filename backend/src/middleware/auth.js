// /backend/src/middleware/auth.js
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import logger from '../utils/logger.js';

/**
 * ✅ Authenticate middleware: Validates JWT and attaches user to request
 */
export const authenticate = async (req, res, next) => {
  let token;

if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
  try {
    token = req.headers.authorization.split(' ')[1];
    // console.log('🔑 [authenticate] token is:', token); // ✅ now it's defined
      const THE_REAL_SECRET = '8hSDf38r!dsf78sdf23@GJHkh22$2hsdf9'; // Paste your secret here
      const decoded = jwt.verify(token, THE_REAL_SECRET); // Use the hardcoded variable
    // const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Find user by ID from token payload (either userId or id)
      req.user = await User.findById(decoded.userId || decoded.id).select('-password');

      if (!req.user || !req.user.isActive) {
        return res.status(401).json({ message: 'Not authorized, user not found or inactive' });
      }

      // 👑 Auto-admin if matched by email
      if (req.user.email === process.env.DEV_ADMIN_EMAIL) {
        req.user.plan = 'premium';
        req.user.role = 'admin';
      }

      next();
    } catch (error) {
      logger.error('Authentication error:', error.message);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  } else {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

/**
 * ✅ Authorization middleware: Restrict access by role
 */
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Access denied. Insufficient permissions.' });
  }
  next();
};

/**
 * ✅ Plan check middleware: Restrict premium-only features
 */
export const checkPlan = (requiredPlan = 'premium') => (req, res, next) => {
  if (requiredPlan === 'premium' && req.user?.plan !== 'premium') {
    return res.status(403).json({
      message: 'This is a premium feature.',
      upgrade: true
    });
  }
  next();
};
