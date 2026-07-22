import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  LinearProgress,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  useTheme,
  alpha,
  Divider,
} from '@mui/material';
import {
  Chat as ChatIcon,
  Add,
  TrendingUp,
  Schedule,
  Star,
  Delete,
  DataObject as NotebookIcon,
  History,
  ArrowForward,
  AutoAwesome,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../config/axios';

// ✅ THE FIX: Import path for the new background component.
import BrainNetworkBackground from './BrainNetworkBackground';

// --- Helper Functions & Animation Styles ---
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

const AnimatedBorderStyle = (theme) => ({
  '@keyframes rotate': {
    '100%': { transform: 'rotate(1turn)' },
  },
  position: 'relative',
  '&::before': {
    content: '""',
    position: 'fix',
    zIndex: -1,
    top: '-2px', left: '-2px',
    width: 'calc(100% + 4px)',
    height: 'calc(100% + 4px)',
    borderRadius: 'inherit',
    animation: 'rotate 4s linear infinite',
    background: `linear-gradient(to right, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  },
});

// --- Custom Styled Card Component ---
const GlassCard = ({ children, variants, sx = {} }) => {
  const theme = useTheme();
  return (
    <motion.div variants={variants} style={{ height: '100%' }}>
      <Card
        sx={{
          height: '100%',
          backgroundColor: alpha(theme.palette.background.default, 0.6),
          backdropFilter: 'blur(12px)',
          border: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
          borderRadius: 4,
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          '&:hover': {
            transform: 'translateY(-5px)',
            boxShadow: `0px 10px 20px ${alpha(theme.palette.primary.main, 0.2)}`,
          },
          ...sx,
        }}
      >
        {children}
      </Card>
    </motion.div>
  );
};


// --- CHANGE 1: Redesigned StatCard Component ---
// This new design uses a side-by-side layout. The icon is smaller and
// placed in a circular container for better alignment and spacing.
const StatCard = ({ icon, title, value, footer }) => {
  const theme = useTheme();
  return (
    <GlassCard>
      <CardContent sx={{ display: 'flex', alignItems: 'center', p: 2, gap: 2 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 48,
            height: 48,
            borderRadius: '50%',
            backgroundColor: alpha(theme.palette.primary.main, 0.1),
            color: 'primary.main',
            flexShrink: 0,
          }}
        >
          {/* We clone the element to apply a new size */}
          {React.cloneElement(icon, { sx: { fontSize: '1.5rem' } })}
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
          <Typography variant="body2" color="text.secondary" fontWeight={500} noWrap>
            {title}
          </Typography>
          <Typography variant="h5" fontWeight={700}>
            {value}
          </Typography>
          {footer && <Box mt={0.5}>{footer}</Box>}
        </Box>
      </CardContent>
    </GlassCard>
  );
};


const Dashboard = () => {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalChats: 0, monthlyUsage: 0, totalUsage: 0 });
  const navigate = useNavigate();
  const { user } = useAuth();
  const theme = useTheme();

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [chatsResponse, statsResponse] = await Promise.all([
        api.get('/api/chat?limit=5'),
        api.get('/api/chat/stats')
      ]);
      setChats(chatsResponse.data.chats || []);
      setStats({ totalChats: statsResponse.data.totalChats || 0, monthlyUsage: user?.apiUsage?.monthly || 0, totalUsage: user?.apiUsage?.total || 0 });
    } catch (error) {
      console.error('❌ Fetch error:', error.response?.data || error.message);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchDashboardData(); }, [fetchDashboardData]);

  const handleNewChat = () => navigate(`/chat`);
  const handleDeleteChat = async (chatId) => {
    try { await api.delete(`/api/chat/${chatId}`); fetchDashboardData(); toast.success('Chat deleted successfully'); }
    catch (error) { console.error('Failed to delete chat:', error.message); toast.error('Failed to delete chat'); }
  };
  const getUsagePercentage = () => {
    if (!user || user.plan === 'premium' || !stats.monthlyUsage) return 0;
    return (stats.monthlyUsage / 50) * 100;
  };

  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.07 } } };
  const itemVariants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 100 } } };

  return (
    // The main Box is now a positioning container for the background
    <Box sx={{ position: 'relative' }}>
        <BrainNetworkBackground />
        {/* All content is placed in a new Box with zIndex to ensure it's on top */}
        <Box sx={{ position: 'relative', zIndex: 1, p: 3 }}>
            <motion.div variants={containerVariants} initial="hidden" animate="visible" >
            <Box component="main">
                <motion.div variants={itemVariants}>
                <Box mb={4}>
                    <Typography variant="h4" sx={{ mb: 1, fontWeight: 800,
                    background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    }}>
                    🧠 {getGreeting()}, {user?.firstName}! 👋
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                    Today is {format(new Date(), 'eeee, MMMM do')}. Let's create something amazing.
                    </Typography>
                </Box>
                </motion.div>
                
                <Grid container spacing={3} mb={4}>
                <motion.div variants={itemVariants} style={{ width: '100%', display: 'contents' }}>
                    {/* --- CHANGE 2: Updated Icon Usage --- */}
                    {/* The icons are now passed without sx props, as the StatCard handles styling */}
                    <Grid item xs={12} sm={6} md={3}><StatCard icon={<ChatIcon />} title="Total Chats" value={stats.totalChats} /></Grid>
                    <Grid item xs={12} sm={6} md={3}>
                    <StatCard 
                        icon={<TrendingUp />} 
                        title="Monthly Usage" 
                        value={user?.plan === 'premium' ? '∞' : stats.monthlyUsage} 
                        footer={user?.plan === 'free' && (<><LinearProgress value={getUsagePercentage()} variant="determinate" color="secondary" sx={{mt: 1}} /><Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>{stats.monthlyUsage} / 50 requests</Typography></>)}
                    />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}><StatCard icon={<Schedule />} title="Total Usage" value={stats.totalUsage} /></Grid>
                    <Grid item xs={12} sm={6} md={3}>
                    <StatCard 
                        icon={<Star />} 
                        title="Current Plan" 
                        value={<Chip label={user?.plan || '...'} color={user?.plan === 'premium' ? 'primary' : 'default'} size="small" sx={{ textTransform: 'capitalize' }} />} 
                        footer={user?.plan === 'free' && <Button size="small" onClick={() => navigate('/pricing')} endIcon={<ArrowForward />}>Upgrade Plan</Button>}
                    />
                    </Grid>
                </motion.div>
                </Grid>

                <Grid container spacing={3} mb={4}>
                <Grid item xs={12} md={8}>
                    <motion.div variants={itemVariants} style={{ height: '100%' }}>
                    <GlassCard>
                        <CardContent>
                        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                            <Typography variant="h6" fontWeight={600}>Recent Chats</Typography>
                            <Button variant="outlined" onClick={() => navigate('/history')} startIcon={<History />}>View All</Button>
                        </Box>
                        <Divider sx={{ my: 2, borderColor: alpha(theme.palette.divider, 0.1) }}/>
                        {loading ? (<LinearProgress />) : chats.length === 0 ? (
                            <Box textAlign="center" py={4}>
                            <ChatIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                            <Typography variant="h6" color="text.secondary" mb={2}>Your journey begins here</Typography>
                            <Button variant="contained" onClick={handleNewChat} startIcon={<Add />}>Start Your First Chat</Button>
                            </Box>
                        ) : (
                            <List disablePadding>
                            {chats.map((chat) => (
                                <ListItem
                                key={chat._id}
                                button
                                onClick={() => navigate(`/chat/${chat._id}`)}
                                sx={{ borderRadius: 2, transition: 'all 0.2s ease', borderLeft: '2px solid transparent', '&:hover': { backgroundColor: alpha(theme.palette.action.hover, 0.5), borderLeft: `2px solid ${theme.palette.primary.main}` } }}
                                secondaryAction={
                                    <IconButton edge="end" onClick={(e) => { e.stopPropagation(); handleDeleteChat(chat._id); }}><Delete sx={{ transition: 'color 0.2s', '&:hover': { color: 'error.main' } }} /></IconButton>
                                }
                                >
                                <ListItemText primary={<Typography fontWeight={500}>{chat.title}</Typography>} secondary={`Updated: ${format(new Date(chat.updatedAt), 'MMM d, yyyy HH:mm')}`} />
                                </ListItem>
                            ))}
                            </List>
                        )}
                        </CardContent>
                    </GlassCard>
                    </motion.div>
                </Grid>
                <Grid item xs={12} md={4}>
                    <motion.div variants={itemVariants} style={{ height: '100%' }}>
                    <Box sx={{ p: '2px', borderRadius: 4, height: '100%', ...AnimatedBorderStyle(theme) }}>
                        <Card sx={{ height: '100%', borderRadius: 'inherit', backgroundColor: alpha(theme.palette.background.default, 0.9) }}>
                        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, p: 3 }}>
                            <Typography variant="h6" fontWeight={600}>Quick Actions</Typography>
                            <Button
                            variant="contained"
                            fullWidth
                            onClick={handleNewChat}
                            startIcon={<Add />}
                            sx={{ 
                                py: 1.5,
                                background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                                boxShadow: `0 0 20px ${alpha(theme.palette.primary.main, 0.5)}`,
                                transition: 'transform 0.2s ease-in-out',
                                '&:hover': { transform: 'scale(1.03)', boxShadow: `0 0 30px ${alpha(theme.palette.secondary.main, 0.6)}` }
                            }}
                            >
                            New Chat
                            </Button>
                            {user?.plan === 'premium' && <Button variant="outlined" fullWidth onClick={() => navigate('/notebook')} startIcon={<NotebookIcon />}>Code Notebook</Button>}
                            {user?.plan === 'free' && (
                            <Card sx={{ mt: 'auto', background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})` }}>
                                <CardContent>
                                <Typography variant="h6" color="white" fontWeight={700}><AutoAwesome sx={{ mb: -0.5, mr: 1 }}/>Unlock Premium</Typography>
                                <Typography variant="body2" color={alpha('#ffffff', 0.8)} mb={2}>Unlimited usage, file analysis, image generation, and more.</Typography>
                                <Button variant="contained" size="small" fullWidth onClick={() => navigate('/pricing')} sx={{ backgroundColor: 'white', color: 'primary.main', '&:hover': { backgroundColor: alpha('#ffffff', 0.9) }}}>View Plans</Button>
                                </CardContent>
                            </Card>
                            )}
                        </CardContent>
                        </Card>
                    </Box>
                    </motion.div>
                </Grid>
                </Grid>
            </Box>
            </motion.div>
        </Box>
    </Box>
  );
};

export default Dashboard;