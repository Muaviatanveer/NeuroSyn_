import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  Switch,
  FormControlLabel,  
  CircularProgress,
  alpha,
  useTheme, 
} from '@mui/material'; 
import { Check, Star, /*Bolt*/ Speed, Security, CloudUpload, Image, VolumeUp, Psychology } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import axios from '../config/axios'; 
import toast from 'react-hot-toast';

const Pricing = () => {
  const [loading, setLoading] = useState(false);
  const [annual, setAnnual] = useState(false);
  const [paddle, setPaddle] = useState(null);
  const { user } = useAuth();
  const theme = useTheme();

  useEffect(() => {
    const initializePaddle = async () => {
      if (window.Paddle) {
        window.Paddle.Environment.set(process.env.REACT_APP_PADDLE_ENVIRONMENT || 'sandbox');
        window.Paddle.Setup({ 
  vendor: parseInt(process.env.REACT_APP_PADDLE_VENDOR_ID) 
});
        setPaddle(window.Paddle);
      } else {
        const script = document.createElement('script');
        script.src = 'https://cdn.paddle.com/paddle/paddle.js';
        script.onload = () => {
          window.Paddle.Environment.set(process.env.REACT_APP_PADDLE_ENVIRONMENT || 'sandbox');
          window.Paddle.Setup({ 
            vendor: parseInt(process.env.REACT_APP_PADDLE_VENDOR_ID) 
          });
          setPaddle(window.Paddle);
        };
        document.head.appendChild(script);
      }
    };

    initializePaddle();
  }, []);

  const plans = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      period: 'month',
      description: 'Perfect for getting started',
      features: [
        '50 AI requests per month',
        'Basic chat functionality',
        'Standard support',
        'Export chat history',
        'Light & Dark themes',
        'Mobile responsive',
      ],
      limitations: [
        'No file upload',
        'No image generation',
        'No voice features',
        'Limited to basic AI responses',
        'No priority support',
        'Standard rate limits',
      ],
      popular: false,
      buttonText: 'Get Started',
      color: 'default',
    },
    {
      id: 'premium',
      name: 'Premium',
      price: annual ? 199 : 19.99,
      period: annual ? 'year' : 'month',
      description: 'Unleash the full power of Hybrid AI',
      features: [
        'Unlimited AI requests',
        'Hybrid AI responses (GPT-4 + Claude + Gemini)',
        'File upload & processing (PDF, Word, Images)',
        'AI image generation with DALL-E 3',
        'Voice-to-text & text-to-speech',
        'Priority support & faster responses',
        'Advanced export options (PDF, JSON, TXT)',
        'Real-time collaboration features',
        'API access for integrations',
        'Custom AI model preferences',
        'Advanced analytics dashboard',
        'Unlimited chat history',
      ],
      popular: true,
      buttonText: 'Upgrade Now',
      color: 'primary',
      savings: annual ? 'Save $40/year' : null,
    }
  ];

  const handleSubscribe = async (planId) => {
    if (!user) {
      toast.error('Please login to subscribe');
      return;
    }

    if (planId === 'free') {
      toast.info('You are already on the free plan');
      return;
    }

    if (!paddle) {
      toast.error('Payment system not loaded. Please refresh and try again.');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post('/api/payment/create-checkout', {
        planId: planId,
        annual: annual,
      });

      if (response.data.success) {
        paddle.Checkout.open({
          override: response.data.checkoutUrl,
          successCallback: function(data) {
            toast.success('Subscription successful! Welcome to Premium!');
            setTimeout(() => {
              window.location.href = '/dashboard?success=true';
            }, 2000);
          },
          closeCallback: function(data) {
            console.log('Checkout closed:', data);
            setLoading(false);
          }
        });
      } else {
        throw new Error('Failed to create checkout session');
      }
    } catch (error) {
      console.error('Subscription error:', error);
      toast.error('Failed to start subscription process');
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
  };

  const features = [
    {
      icon: <Psychology sx={{ fontSize: 48, color: 'primary.main' }} />,
      title: 'Hybrid AI Intelligence',
      description: 'Combines GPT-4, Claude 4 Opus, and Gemini 1.5 Pro for superior intelligence',
    },
    {
      icon: <Speed sx={{ fontSize: 48, color: 'primary.main' }} />,
      title: 'Lightning Fast Responses',
      description: 'Parallel processing ensures you get comprehensive answers in seconds',
    },
    {
      icon: <Security sx={{ fontSize: 48, color: 'primary.main' }} />,
      title: 'Enterprise Security',
      description: 'Your conversations are encrypted and never stored permanently',
    },
    {
      icon: <CloudUpload sx={{ fontSize: 48, color: 'primary.main' }} />,
      title: 'Smart File Processing',
      description: 'Upload and analyze PDFs, Word docs, images, and more with AI',
    },
    {
      icon: <Image sx={{ fontSize: 48, color: 'primary.main' }} />,
      title: 'AI Image Generation',
      description: 'Create stunning images from text descriptions using DALL-E 3',
    },
    {
      icon: <VolumeUp sx={{ fontSize: 48, color: 'primary.main' }} />,
      title: 'Voice Integration',
      description: 'Speak your questions and listen to AI responses naturally',
    },
  ];

  const faqs = [
    {
      question: 'How does Hybrid AI work?',
      answer: 'Your question is sent to multiple AI models simultaneously (GPT-4, Claude 4 Opus, and Gemini 1.5 Pro). Their responses are then intelligently merged by Claude 3 Opus to provide the most accurate and comprehensive answer possible.',
    },
    {
      question: 'Can I cancel anytime?',
      answer: 'Yes, you can cancel your subscription at any time. You\'ll continue to have access to premium features until the end of your billing period, then automatically switch to the free plan.',
    },
    {
      question: 'Is my data secure?',
      answer: 'Absolutely. We use enterprise-grade encryption for all data transmission and storage. Your conversations are never stored permanently, and we never train AI models on your data. Your privacy is our top priority.',
    },
    {
      question: 'What file types are supported?',
      answer: 'Premium users can upload PDF files, Word documents (.doc/.docx), plain text files, and images (JPG, PNG, GIF) up to 10MB each. Our AI can extract text from these files and answer questions about their content.',
    },
    {
      question: 'How accurate are the AI responses?',
      answer: 'Our Hybrid AI system provides significantly more accurate responses than single AI models by combining the strengths of multiple leading AI systems and eliminating individual model weaknesses through intelligent fusion.',
    },
    {
      question: 'Do you offer refunds?',
      answer: 'Yes, we offer a 30-day money-back guarantee for all premium subscriptions. If you\'re not completely satisfied, contact our support team for a full refund.',
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <motion.div variants={itemVariants}>
          <Box textAlign="center" mb={8}>
            <Typography
              variant="h2"
              component="h1"
              fontWeight={700}
              mb={2}
              sx={{
                fontSize: { xs: '2.5rem', md: '3.5rem' },
                background: 'linear-gradient(45deg, #6366f1, #f59e0b)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Choose Your Plan
            </Typography>
            <Typography variant="h6" color="text.secondary" mb={4} sx={{ maxWidth: 600, mx: 'auto' }}>
              Unlock the full potential of Hybrid AI technology and experience the future of intelligent assistance
            </Typography>
            
            <FormControlLabel
              control={
                <Switch
                  checked={annual}
                  onChange={(e) => setAnnual(e.target.checked)}
                  color="primary"
                />
              }
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <Typography variant="body1">Annual billing</Typography>
                  <Chip label="Save 20%" size="small" color="primary" />
                </Box>
              }
            />
          </Box>
        </motion.div>

        <Grid container spacing={4} justifyContent="center" mb={8}>
          {plans.map((plan, index) => (
            <Grid item xs={12} md={6} lg={5} key={plan.id}>
              <motion.div
                variants={itemVariants}
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <Card
                  sx={{
                    height: '100%',
                    position: 'relative',
                    border: plan.popular ? 2 : 1,
                    borderColor: plan.popular ? 'primary.main' : 'divider',
                    transform: plan.popular ? 'scale(1.05)' : 'none',
                    background: plan.popular 
                      ? `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.1)}, ${alpha(theme.palette.secondary.main, 0.05)})`
                      : 'background.paper',
                  }}
                >
                  {plan.popular && (
                    <Chip
                      label="Most Popular"
                      color="primary"
                      icon={<Star />}
                      sx={{
                        position: 'absolute',
                        top: -12,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        fontWeight: 600,
                      }}
                    />
                  )}
                  
                  <CardContent sx={{ p: 4, textAlign: 'center' }}>
                    <Typography variant="h4" fontWeight={600} mb={1}>
                      {plan.name}
                    </Typography>
                    
                    <Typography variant="body1" color="text.secondary" mb={3}>
                      {plan.description}
                    </Typography>
                    
                    <Box mb={4}>
                      <Typography variant="h2" fontWeight={700} component="span" color="primary">
                        ${plan.price}
                      </Typography>
                      <Typography variant="h6" color="text.secondary" component="span">
                        /{plan.period}
                      </Typography>
                      {plan.savings && (
                        <Typography variant="body2" color="success.main" sx={{ mt: 1 }}>
                          {plan.savings}
                        </Typography>
                      )}
                    </Box>

                    <Button
                      variant={plan.popular ? "contained" : "outlined"}
                      size="large"
                      fullWidth
                      onClick={() => handleSubscribe(plan.id)}
                      disabled={loading || (user?.plan === plan.id)}
                      sx={{ 
                        mb: 4, 
                        py: 1.5, 
                        fontSize: '1.1rem',
                        boxShadow: plan.popular ? 3 : 0,
                        '&:hover': {
                          boxShadow: plan.popular ? 6 : 1,
                        }
                      }}
                    >
                      {loading ? (
                        <CircularProgress size={24} />
                      ) : user?.plan === plan.id ? (
                        'Current Plan'
                      ) : (
                        plan.buttonText
                      )}
                    </Button>

                    <Box textAlign="left">
                      <Typography variant="h6" mb={2} fontWeight={600} color="text.primary">
                        What's included:
                      </Typography>
                      <List dense>
                        {plan.features.map((feature, featureIndex) => (
                          <ListItem key={featureIndex} sx={{ px: 0, py: 0.5 }}>
                            <ListItemIcon sx={{ minWidth: 32 }}>
                              <Check color="primary" fontSize="small" />
                            </ListItemIcon>
                            <ListItemText
                              primary={feature}
                              primaryTypographyProps={{
                                variant: 'body2',
                                fontWeight: 500,
                              }}
                            />
                          </ListItem>
                        ))}
                        
                        {plan.limitations && (
                          <>
                            <Typography variant="subtitle2" sx={{ mt: 2, mb: 1, opacity: 0.7 }}>
                              Not included:
                            </Typography>
                            {plan.limitations.map((limitation, limitIndex) => (
                              <ListItem key={`limit-${limitIndex}`} sx={{ px: 0, py: 0.25, opacity: 0.6 }}>
                                <ListItemIcon sx={{ minWidth: 32 }}>
                                  <Box
                                    sx={{
                                      width: 16,
                                      height: 16,
                                      border: 1,
                                      borderColor: 'text.secondary',
                                      borderRadius: '50%',
                                    }}
                                  />
                                </ListItemIcon>
                                <ListItemText
                                  primary={limitation}
                                  primaryTypographyProps={{
                                    variant: 'body2',
                                    color: 'text.secondary',
                                  }}
                                />
                              </ListItem>
                            ))}
                          </>
                        )}
                      </List>
                    </Box>
                  </CardContent>
                </Card>
              </motion.div>
            </Grid>
          ))}
        </Grid>

        <motion.div variants={itemVariants}>
          <Box mt={8}>
            <Typography variant="h4" textAlign="center" mb={6} fontWeight={600}>
              Why Choose NeuroSyn Premium?
            </Typography>
            
            <Grid container spacing={4}>
              {features.map((feature, index) => (
                <Grid item xs={12} md={4} key={index}>
                  <motion.div
                    variants={itemVariants}
                    whileHover={{ scale: 1.05 }}
                    transition={{ type: "spring", stiffness: 300 }}
                  >
                    <Card
                      sx={{
                        height: '100%',
                        p: 3,
                        textAlign: 'center',
                        border: 1,
                        borderColor: 'divider',
                        '&:hover': {
                          borderColor: 'primary.main',
                          boxShadow: 3,
                        }
                      }}
                    >
                      <Box mb={2}>{feature.icon}</Box>
                      <Typography variant="h6" mb={2} fontWeight={600}>
                        {feature.title}
                      </Typography>
                      <Typography color="text.secondary">
                        {feature.description}
                      </Typography>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Box>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Box mt={8}>
            <Typography variant="h4" textAlign="center" mb={6} fontWeight={600}>
              Frequently Asked Questions
            </Typography>
            
            <Grid container spacing={4}>
              {faqs.map((faq, index) => (
                <Grid item xs={12} md={6} key={index}>
                  <motion.div
                    variants={itemVariants}
                    initial="hidden"
                    animate="visible"
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card sx={{ height: '100%', p: 3 }}>
                      <Typography variant="h6" mb={2} fontWeight={600} color="primary">
                        {faq.question}
                      </Typography>
                      <Typography color="text.secondary" lineHeight={1.6}>
                        {faq.answer}
                      </Typography>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Box>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Box
            sx={{
              textAlign: 'center',
              py: 8,
              px: 4,
              mt: 8,
              background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.1)}, ${alpha(theme.palette.secondary.main, 0.05)})`,
              borderRadius: 3,
              border: 1,
              borderColor: 'primary.main',
            }}
          >
            <Typography variant="h3" component="h2" mb={3} fontWeight={600}>
              Ready to Experience the Future?
            </Typography>
            <Typography variant="h6" color="text.secondary" mb={4} sx={{ maxWidth: 600, mx: 'auto' }}>
              Join thousands of users who have already discovered the power of Hybrid AI technology. 
              Start your journey with the most intelligent AI assistant today.
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                size="large"
                onClick={() => handleSubscribe('premium')}
                disabled={loading}
                sx={{ 
                  px: 6, 
                  py: 2, 
                  fontSize: '1.2rem',
                  boxShadow: 3,
                  '&:hover': {
                    boxShadow: 6,
                  }
                }}
              >
                {loading ? <CircularProgress size={24} /> : 'Start Premium Trial'}
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => window.location.href = '/register'}
                sx={{ px: 6, py: 2, fontSize: '1.2rem' }}
              >
                Try Free Plan
              </Button>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
              ✨ 30-day money-back guarantee • Cancel anytime • No hidden fees
            </Typography>
          </Box>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Box mt={6} textAlign="center">
            <Typography variant="body2" color="text.secondary">
              🔒 Secure payment processing by Paddle • 
              🌍 Global tax compliance included • 
              💳 All major payment methods accepted
            </Typography>
          </Box>
        </motion.div>
      </Container>
    </motion.div>
  );
};

export default Pricing;
