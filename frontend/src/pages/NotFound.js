import React from 'react';
import { Box, Container, Typography, Button, useTheme, alpha } from '@mui/material';
import { Home } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import BrainNetworkBackground from './BrainNetworkBackground';

const NotFound = () => {
  const navigate = useNavigate();
  const theme = useTheme();

  return (
    <Box sx={{
      position: 'relative',
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
    }}>
      <BrainNetworkBackground />
      <Container maxWidth="sm" sx={{ position: 'relative', zIndex: 1 }}>
        <Box
          sx={{
            textAlign: 'center',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: '6rem', md: '10rem' },
                fontWeight: 800,
                mb: 2,
                background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: `0 0 25px ${alpha(theme.palette.primary.main, 0.4)}`,
              }}
            >
              404
            </Typography>
            
            <Typography variant="h4" component="h1" mb={2} fontWeight={600}>
              Page Not Found
            </Typography>
            
            <Typography variant="body1" color="text.secondary" mb={4}>
              Oops! The page you're looking for doesn't exist or has been moved.
            </Typography>
            
            <Button
              variant="contained"
              startIcon={<Home />}
              onClick={() => navigate('/')}
              size="large"
              sx={{
                  py: 1.5,
                  px: 4,
                  background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                  boxShadow: `0 0 20px ${alpha(theme.palette.primary.main, 0.5)}`,
                  transition: 'transform 0.2s ease-in-out',
                  '&:hover': { transform: 'scale(1.05)', boxShadow: `0 0 30px ${alpha(theme.palette.secondary.main, 0.6)}` }
              }}
            >
              Go Home
            </Button>
          </motion.div>
        </Box>
      </Container>
    </Box>
  );
};

export default NotFound;