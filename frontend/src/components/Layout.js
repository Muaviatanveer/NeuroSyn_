import React, { useState } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  useTheme,
  useMediaQuery,
  Divider,
  alpha,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  Add,
  Insights,
  AccountCircle,
  Logout,
  AutoAwesome, 
  Settings,
  AdminPanelSettings,
  Brightness4,
  Brightness7,
  Brush, 
  Science as ScienceIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCustomTheme } from '../context/ThemeContext';

const drawerWidth = 280;

const Layout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [anchorEl, setAnchorEl] = useState(null);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { theme: currentTheme, toggleTheme } = useCustomTheme();

  // ✅ CONDITIONAL LAYOUT: Check if the current page is the chat page.
  const isChatPage = location.pathname.startsWith('/chat');

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleDesktopDrawerToggle = () => {
    setIsDrawerOpen(!isDrawerOpen);
  };

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleProfileMenuClose();
    logout();
    navigate('/');
  };

  const currentDrawerWidth = isDrawerOpen ? drawerWidth : 0;

  const menuItems = [
    { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard' },
    { text: 'New Chat', icon: <Add />, path: '/chat' },
  ];
  if (user?.plan === 'premium') {
    menuItems.push({ text: 'InsightFusion', icon: <Insights />, path: '/insightfusion' });
    menuItems.push({ text: 'Sketch-to-Code', icon: <Brush />, path: '/sketch-to-code' });
    menuItems.push({ text: 'Analysis History', icon: <ScienceIcon />, path: '/analysis/history' },)
  }
  if (user?.role === 'admin') {
    menuItems.push({ text: 'Admin Panel', icon: <AdminPanelSettings />, path: '/admin' });
    menuItems.push({ text: 'Nuclear X Control', icon: <AutoAwesome />, path: '/nuclear-control' });
  }

  const drawerContent = (
    <Box sx={{ overflow: 'hidden' }}>
      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '64px' }}>
        <Typography variant="h5" sx={{ fontWeight: 700, background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          NeuroSyn
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ mt: -0.5 }}>
          Hybrid AI Assistant
        </Typography>
      </Box>
      <Divider sx={{ borderColor: alpha(theme.palette.divider, 0.2) }} />
      <List sx={{ p: 1 }}>
        {menuItems.map((item) => (
          <ListItem
            button key={item.text}
            onClick={() => { navigate(item.path); if (isMobile) setMobileOpen(false); }}
            sx={{
              backgroundColor: location.pathname.startsWith(item.path) ? alpha(theme.palette.primary.main, 0.2) : 'transparent',
              border: '1px solid', borderColor: location.pathname.startsWith(item.path) ? theme.palette.primary.main : 'transparent',
              color: location.pathname.startsWith(item.path) ? theme.palette.primary.light : 'text.secondary',
              my: 0.5, borderRadius: 2, transition: 'all 0.2s ease-in-out',
              '&:hover': { backgroundColor: alpha(theme.palette.primary.main, 0.1), borderColor: alpha(theme.palette.primary.main, 0.5), color: theme.palette.primary.light, },
            }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.text} primaryTypographyProps={{ fontWeight: 500 }} />
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', height: '100vh' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${currentDrawerWidth}px)` },
          ml: { md: `${currentDrawerWidth}px` },
          transition: theme.transitions.create(['width', 'margin'], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
          background: alpha(theme.palette.background.default, 0.5),
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid',
          borderColor: 'transparent',
          borderImage: `linear-gradient(to right, transparent, ${alpha(theme.palette.divider, 0.2)}, transparent) 1`,
        }}
      >
        <Toolbar>
          <IconButton color="inherit" aria-label="open drawer" edge="start" onClick={handleDrawerToggle} sx={{ mr: 2, display: { md: 'none' } }}>
            <MenuIcon />
          </IconButton>
          <IconButton color="inherit" aria-label="toggle drawer" edge="start" onClick={handleDesktopDrawerToggle}
            sx={{
              display: { xs: 'none', md: 'block' },
              visibility: location.pathname.startsWith('/chat') ? 'visible' : 'hidden',
              mr: 2,
            }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, fontWeight: 600 }}>
            {location.pathname === '/dashboard' && 'Dashboard'}
            {location.pathname.startsWith('/chat') && 'NeuroSyn Chat'}
            {location.pathname.startsWith('/insightfusion') && 'InsightFusion'}
            {location.pathname.startsWith('/sketch-to-code') && 'Sketch-to-Code'}
            {location.pathname === '/profile' && 'Profile'}
            {location.pathname.startsWith('/admin') && 'Admin Panel'}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton onClick={toggleTheme} color="inherit">{currentTheme === 'dark' ? <Brightness7 /> : <Brightness4 />}</IconButton>
            <IconButton onClick={handleProfileMenuOpen} color="inherit"><Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: '0.875rem' }}>{user?.firstName?.[0]}{user?.lastName?.[0]}</Avatar></IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: currentDrawerWidth }, flexShrink: { md: 0 }, transition: theme.transitions.create('width', { easing: theme.transitions.easing.sharp, duration: theme.transitions.duration.enteringScreen }) }}>
        <Drawer variant="temporary" open={mobileOpen} onClose={handleDrawerToggle} ModalProps={{ keepMounted: true }}
          sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, background: alpha(theme.palette.background.default, 0.7), backdropFilter: 'blur(8px)', borderRight: 'none' } }}
        >
          {drawerContent}
        </Drawer>
        <Drawer variant="permanent" open
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: currentDrawerWidth,
              transition: theme.transitions.create('width', {
                easing: theme.transitions.easing.sharp,
                duration: theme.transitions.duration.enteringScreen,
              }),
              overflowX: 'hidden',
              background: alpha(theme.palette.background.default, 0.5),
              backdropFilter: 'blur(8px)',
              borderRight: `2px solid ${alpha(theme.palette.divider, 0.1)}`,
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${currentDrawerWidth}px)` },
          height: '100vh',
          transition: theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
          // ✅ CONDITIONAL SCROLLING FIX:
          // For chat, create a fixed container. For everything else, allow scrolling.
          overflow: isChatPage ? 'hidden' : 'auto',
        }}
      >
        <Toolbar /> {/* Spacer for AppBar */}

        {/* This conditional wrapper ensures the chat page has the correct height for its internal layout */}
        <Box sx={{ 
          height: isChatPage ? 'calc(100% - 64px)' : 'auto', // 64px is AppBar height
          p: isChatPage ? 0 : 3, // No padding for the chat container, but padding for others
        }}>
          {children}
        </Box>
      </Box>

      <Menu
        anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleProfileMenuClose} onClick={handleProfileMenuClose}
        PaperProps={{ sx: { background: alpha(theme.palette.background.paper, 0.8), backdropFilter: 'blur(8px)' } }}
      >
        <MenuItem onClick={() => navigate('/profile')}><ListItemIcon><AccountCircle fontSize="small" /></ListItemIcon>Profile</MenuItem>
        <MenuItem onClick={() => navigate('/profile')}><ListItemIcon><Settings fontSize="small" /></ListItemIcon>Settings</MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout}><ListItemIcon><Logout fontSize="small" /></ListItemIcon>Logout</MenuItem>
      </Menu>
    </Box>
  );
};

export default Layout;