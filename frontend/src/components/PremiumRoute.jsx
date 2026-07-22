// src/components/PremiumRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Box, CircularProgress } from '@mui/material';

const PremiumRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  // 1. Wait for auth state to load to prevent premature redirects
  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
        <CircularProgress />
      </Box>
    );
  }

  // 2. If no user, redirect to login, preserving the intended destination
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // 3. If user is not premium, redirect to the main dashboard
  if (user.plan !== 'premium') {
    return <Navigate to="/dashboard" replace />;
  }

  // 4. If the user is authenticated and has a premium plan, render the page
  return children;
};

export default PremiumRoute;