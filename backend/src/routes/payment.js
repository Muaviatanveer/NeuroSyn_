const express = require('express');
const crypto = require('crypto');
const axios = require('axios');
const User = require('../models/User');
const logger = require('../utils/logger');

const router = express.Router();

// Paddle configuration
const PADDLE_VENDOR_ID = process.env.PADDLE_VENDOR_ID;
const PADDLE_API_KEY = process.env.PADDLE_API_KEY;
const PADDLE_PUBLIC_KEY = process.env.PADDLE_PUBLIC_KEY;
const PADDLE_WEBHOOK_SECRET = process.env.PADDLE_WEBHOOK_SECRET;
const PADDLE_ENVIRONMENT = process.env.PADDLE_ENVIRONMENT || 'sandbox';

// Paddle API base URL
const PADDLE_API_BASE = PADDLE_ENVIRONMENT === 'production' 
  ? 'https://vendors.paddle.com/api/2.0'
  : 'https://sandbox-vendors.paddle.com/api/2.0';

// Get pricing plans
router.get('/plans', (req, res) => {
  const plans = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      currency: 'USD',
      interval: 'month',
      features: [
        '50 AI requests per month',
        'Basic chat functionality',
        'Limited file upload',
        'Standard support'
      ],
      limits: {
        monthlyRequests: 50,
        fileUpload: false,
        imageGeneration: false
      }
    },
    {
      id: 'premium',
      name: 'Premium',
      price: 19.99,
      currency: 'USD',
      interval: 'month',
      paddleProductId: '12345', // Replace with your actual Paddle product ID
      features: [
        'Unlimited AI requests',
        'Advanced hybrid AI responses',
        'File upload and processing',
        'Image generation',
        'Priority support',
        'Export functionality',
        'Voice features'
      ],
      limits: {
        monthlyRequests: -1,
        fileUpload: true,
        imageGeneration: true
      }
    }
  ];

  res.json(plans);
});

// Generate pay link for Paddle checkout
router.post('/create-checkout', async (req, res) => {
  try {
    const { planId } = req.body;

    if (planId !== 'premium') {
      return res.status(400).json({ message: 'Invalid plan selected' });
    }

    // Paddle Pay Link generation
    const paddleData = {
      vendor_id: PADDLE_VENDOR_ID,
      vendor_auth_code: PADDLE_API_KEY,
      product_id: '12345', // Replace with your Paddle product ID
      title: 'NeuroSyn Premium Subscription',
      webhook_url: `${process.env.FRONTEND_URL}/api/payment/webhook`,
      prices: ['USD:19.99'],
      recurring_prices: ['USD:19.99'],
      trial_days: 7,
      customer_email: req.user.email,
      customer_country: 'US',
      marketing_consent: '0',
      passthrough: JSON.stringify({
        user_id: req.user._id.toString(),
        plan_id: planId
      }),
      return_url: `${process.env.FRONTEND_URL}/dashboard?success=true`,
      quantity_variable: 0,
      expires: new Date(Date.now() + 3600000).toISOString() // 1 hour from now
    };

    const response = await axios.post(`${PADDLE_API_BASE}/product/generate_pay_link`, paddleData);

    if (response.data.success) {
      res.json({ 
        checkoutUrl: response.data.response.url,
        success: true 
      });
    } else {
      throw new Error('Failed to create Paddle checkout');
    }

  } catch (error) {
    logger.error('Create Paddle checkout error:', error);
    res.status(500).json({ message: 'Failed to create checkout session' });
  }
});

// Paddle webhook handler
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const signature = req.headers['paddle-signature'];
    const body = req.body;

    // Verify Paddle webhook signature
    if (!verifyPaddleSignature(body, signature)) {
      logger.error('Invalid Paddle webhook signature');
      return res.status(400).send('Invalid signature');
    }

    const eventData = JSON.parse(body.toString());
    logger.info('Paddle webhook received:', eventData.alert_name);

    switch (eventData.alert_name) {
      case 'subscription_created':
        await handleSubscriptionCreated(eventData);
        break;
      
      case 'subscription_updated':
        await handleSubscriptionUpdated(eventData);
        break;
      
      case 'subscription_cancelled':
        await handleSubscriptionCancelled(eventData);
        break;
      
      case 'subscription_payment_succeeded':
        await handlePaymentSucceeded(eventData);
        break;
      
      case 'subscription_payment_failed':
        await handlePaymentFailed(eventData);
        break;
      
      default:
        logger.info(`Unhandled Paddle webhook: ${eventData.alert_name}`);
    }

    res.status(200).send('OK');
  } catch (error) {
    logger.error('Paddle webhook processing error:', error);
    res.status(500).send('Webhook processing failed');
  }
});

// Verify Paddle webhook signature
function verifyPaddleSignature(body, signature) {
  const publicKey = PADDLE_PUBLIC_KEY;
  const verify = crypto.createVerify('sha1');
  verify.update(body);
  return verify.verify(publicKey, signature, 'base64');
}

// Handle subscription created
async function handleSubscriptionCreated(eventData) {
  try {
    const passthrough = JSON.parse(eventData.passthrough);
    const userId = passthrough.user_id;
    const planId = passthrough.plan_id;

    await User.findByIdAndUpdate(userId, {
      plan: planId,
      paddleCustomerId: eventData.user_id,
      paddleSubscriptionId: eventData.subscription_id,
      paddleSubscriptionStatus: eventData.status,
      'apiUsage.monthly': 0 // Reset monthly usage
    });

    logger.info(`Subscription created for user ${userId}`);
  } catch (error) {
    logger.error('Handle subscription created error:', error);
  }
}

// Handle subscription updated
async function handleSubscriptionUpdated(eventData) {
  try {
    const user = await User.findOne({ 
      paddleSubscriptionId: eventData.subscription_id 
    });
    
    if (user) {
      await User.findByIdAndUpdate(user._id, {
        paddleSubscriptionStatus: eventData.status,
        plan: eventData.status === 'active' ? 'premium' : 'free'
      });

      logger.info(`Subscription updated for user ${user._id}`);
    }
  } catch (error) {
    logger.error('Handle subscription updated error:', error);
  }
}

// Handle subscription cancelled
async function handleSubscriptionCancelled(eventData) {
  try {
    const user = await User.findOne({ 
      paddleSubscriptionId: eventData.subscription_id 
    });
    
    if (user) {
      await User.findByIdAndUpdate(user._id, {
        plan: 'free',
        paddleSubscriptionStatus: 'cancelled',
        paddleSubscriptionId: null
      });

      logger.info(`Subscription cancelled for user ${user._id}`);
    }
  } catch (error) {
    logger.error('Handle subscription cancelled error:', error);
  }
}

// Handle payment succeeded
async function handlePaymentSucceeded(eventData) {
  try {
    const user = await User.findOne({ 
      paddleSubscriptionId: eventData.subscription_id 
    });
    
    if (user) {
      // Reset monthly usage on successful payment
      await User.findByIdAndUpdate(user._id, {
        'apiUsage.monthly': 0,
        paddleSubscriptionStatus: 'active'
      });

      logger.info(`Payment succeeded for user ${user._id}`);
    }
  } catch (error) {
    logger.error('Handle payment succeeded error:', error);
  }
}

// Handle payment failed
async function handlePaymentFailed(eventData) {
  try {
    const user = await User.findOne({ 
      paddleSubscriptionId: eventData.subscription_id 
    });
    
    if (user) {
      logger.warn(`Payment failed for user ${user._id}`);
      // Optionally downgrade user or send notification
    }
  } catch (error) {
    logger.error('Handle payment failed error:', error);
  }
}

// Get user's current subscription
router.get('/subscription', async (req, res) => {
  try {
    const user = req.user;
    let subscription = null;

    if (user.paddleSubscriptionId) {
      // Get subscription details from Paddle
      const response = await axios.post(`${PADDLE_API_BASE}/subscription/users`, {
        vendor_id: PADDLE_VENDOR_ID,
        vendor_auth_code: PADDLE_API_KEY,
        subscription_id: user.paddleSubscriptionId
      });

      if (response.data.success) {
        subscription = response.data.response[0];
      }
    }

    res.json({
      plan: user.plan,
      subscription: subscription,
      usage: user.apiUsage
    });

  } catch (error) {
    logger.error('Get subscription error:', error);
    res.status(500).json({ message: 'Failed to get subscription info' });
  }
});

// Cancel subscription
router.post('/cancel-subscription', async (req, res) => {
  try {
    if (!req.user.paddleSubscriptionId) {
      return res.status(400).json({ message: 'No active subscription found' });
    }

    const response = await axios.post(`${PADDLE_API_BASE}/subscription/users_cancel`, {
      vendor_id: PADDLE_VENDOR_ID,
      vendor_auth_code: PADDLE_API_KEY,
      subscription_id: req.user.paddleSubscriptionId
    });

    if (response.data.success) {
      res.json({ message: 'Subscription cancelled successfully' });
    } else {
      throw new Error('Failed to cancel subscription');
    }

  } catch (error) {
    logger.error('Cancel subscription error:', error);
    res.status(500).json({ message: 'Failed to cancel subscription' });
  }
});

module.exports = router;
