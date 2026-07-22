import express from 'express';
import User from '../models/User.js';
import Chat from '../models/Chat.js';
import { authorize } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = express.Router();

// All admin routes require admin role
router.use(authorize('admin'));

// Get dashboard statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await Promise.all([
      User.countDocuments({ isActive: true }),
      User.countDocuments({ plan: 'premium', isActive: true }),
      User.countDocuments({ plan: 'free', isActive: true }),
      Chat.countDocuments({ isActive: true }),
      User.aggregate([
        { $group: { _id: null, totalUsage: { $sum: '$apiUsage.total' } } }
      ])
    ]);

    const [totalUsers, premiumUsers, freeUsers, totalChats, usageResult] = stats;
    const totalApiUsage = usageResult[0]?.totalUsage || 0;

    // Recent activity
    const recentUsers = await User.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('firstName lastName email plan createdAt lastLogin');

    const recentChats = await Chat.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('userId', 'firstName lastName email')
      .select('title createdAt userId');

    res.json({
      overview: {
        totalUsers,
        premiumUsers,
        freeUsers,
        totalChats,
        totalApiUsage
      },
      recentActivity: {
        users: recentUsers,
        chats: recentChats
      }
    });

  } catch (error) {
    logger.error('Admin stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all users with pagination
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', plan = '', status = 'active' } = req.query;
    
    const query = {};
    
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (plan) {
      query.plan = plan;
    }
    
    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }

    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-password');

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });

  } catch (error) {
    logger.error('Admin get users error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update user (ban/unban, change plan)
router.patch('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive, plan, role } = req.body;
    
    const updateData = {};
    if (typeof isActive === 'boolean') updateData.isActive = isActive;
    if (plan) updateData.plan = plan;
    if (role) updateData.role = role;

    const user = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    logger.info(`Admin ${req.user.email} updated user ${user.email}`);
    res.json(user);

  } catch (error) {
    logger.error('Admin update user error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get user's chats
router.get('/users/:userId/chats', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const chats = await Chat.find({ userId, isActive: true })
      .sort({ updatedAt: -1 })
      .limit(50)
      .select('title createdAt updatedAt messages');

    res.json(chats);

  } catch (error) {
    logger.error('Admin get user chats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// System settings
router.get('/settings', async (req, res) => {
  try {
    // Return system settings (you can store these in a separate collection)
    const settings = {
      maintenance: false,
      maxFreeRequests: 50,
      maxFileSize: 10 * 1024 * 1024,
      allowedFileTypes: ['pdf', 'doc', 'docx', 'txt', 'jpg', 'png', 'gif'],
      apiLimits: {
        free: 50,
        premium: -1
      }
    };

    res.json(settings);

  } catch (error) {
    logger.error('Admin get settings error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Usage analytics
router.get('/analytics', async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    let startDate = new Date();
    switch (period) {
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(startDate.getDate() - 90);
        break;
      default:
        startDate.setDate(startDate.getDate() - 30);
    }

    // User registrations over time
    const userRegistrations = await User.aggregate([
      {
        $match: { createdAt: { $gte: startDate } }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Chat activity over time
    const chatActivity = await Chat.aggregate([
      {
        $match: { createdAt: { $gte: startDate } }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Plan distribution
    const planDistribution = await User.aggregate([
      {
        $group: {
          _id: "$plan",
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      userRegistrations,
      chatActivity,
      planDistribution,
      period
    });

  } catch (error) {
    logger.error('Admin analytics error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;

