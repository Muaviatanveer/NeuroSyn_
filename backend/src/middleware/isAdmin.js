// backend/src/middleware/isAdmin.js

import User from '../models/User.js'; // Adjust the path to your User model if needed

// This middleware should be used AFTER the `authenticate` middleware.
// It assumes `req.user.id` has already been set.
export const isAdmin = async (req, res, next) => {
  try {
    // The `authenticate` middleware should have already attached the user's ID
    if (!req.user || !req.user.id) {
        return res.status(401).json({ message: 'Authentication error: User not found in request.' });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
        return res.status(401).json({ message: 'User not found in database.' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden: Access is restricted to administrators.' });
    }
    
    // If we reach here, the user is an admin.
    next();
  } catch (error) {
    res.status(500).json({ message: 'Internal server error during admin check.', error: error.message });
  }
};