import express from 'express';
import { body, validationResult } from 'express-validator';
import aiService from '../services/synapseFabric.js';
import { checkPlan } from '../middleware/auth.js';
import User from '../models/User.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Generate image
router.post('/generate', [
  body('prompt').trim().isLength({ min: 1, max: 1000 }),
  body('size').optional().isIn(['256x256', '512x512', '1024x1024', '1792x1024', '1024x1792']),
  body('quality').optional().isIn(['standard', 'hd']),
  body('style').optional().isIn(['vivid', 'natural'])
], checkPlan('premium'), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { prompt, size, quality, style } = req.body;

    if (req.user.plan === 'free') {
      return res.status(403).json({ 
        message: 'Image generation requires premium plan.',
        upgrade: true 
      });
    }

    const options = {
      size: size || '1024x1024',
      quality: quality || 'standard',
      style: style || 'vivid'
    };

    const result = await aiService.generateImage(prompt, options);

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 
        'apiUsage.monthly': 2,
        'apiUsage.total': 2
      }
    });

    res.json({
      success: true,
      ...result, 
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    logger.error('Image generation error:', error);
    res.status(500).json({ 
      message: error.message || 'Image generation failed' 
    });
  }
});

export default router;
