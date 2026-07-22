// import React, { useState, useEffect } from 'react';
// import {
//   Box,
//   Grid,
//   Card,
//   CardContent,
//   Typography,
//   TextField,
//   Button,
//   Switch,
//   FormControlLabel,
//   Divider,
//   Alert,
//   CircularProgress,
//   Chip,
//   LinearProgress,
// } from '@mui/material';
// import { motion } from 'framer-motion';
// import { useAuth } from '../context/AuthContext';
// import { useCustomTheme } from '../context/ThemeContext';
// import axios from '../config/axios'; 
// import toast from 'react-hot-toast';

// const Profile = () => {
//   const [loading, setLoading] = useState(false);
//   const [subscription, setSubscription] = useState(null);
//   const [formData, setFormData] = useState({
//     firstName: '',
//     lastName: '',
//     email: '',
//   });
//   const [passwordData, setPasswordData] = useState({
//     currentPassword: '',
//     newPassword: '',
//     confirmPassword: '',
//   });

//   const { user, updateUser } = useAuth();
//   const { theme, toggleTheme } = useCustomTheme();

//   useEffect(() => {
//     if (user) {
//       setFormData({
//         firstName: user.firstName || '',
//         lastName: user.lastName || '',
//         email: user.email || '',
//       });
//       fetchSubscription();
//     }
//   }, [user]);

//   const fetchSubscription = async () => {
//     try {
//       const response = await axios.get('/api/payment/subscription');
//       setSubscription(response.data);
//     } catch (error) {
//       console.error('Failed to fetch subscription:', error);
//     }
//   };

//   const handleProfileUpdate = async () => {
//     setLoading(true);
//     try {
//       const response = await axios.patch('/api/user/profile', formData);
//       updateUser(response.data);
//       toast.success('Profile updated successfully');
//     } catch (error) {
//       console.error('Profile update failed:', error);
//       toast.error('Failed to update profile');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handlePasswordChange = async () => {
//     if (passwordData.newPassword !== passwordData.confirmPassword) {
//       toast.error('New passwords do not match');
//       return;
//     }

//     if (passwordData.newPassword.length < 6) {
//       toast.error('Password must be at least 6 characters');
//       return;
//     }

//     setLoading(true);
//     try {
//       await axios.patch('/api/user/password', {
//         currentPassword: passwordData.currentPassword,
//         newPassword: passwordData.newPassword,
//       });
      
//       setPasswordData({
//         currentPassword: '',
//         newPassword: '',
//         confirmPassword: '',
//       });
      
//       toast.success('Password updated successfully');
//     } catch (error) {
//       console.error('Password update failed:', error);
//       toast.error('Failed to update password');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const cancelSubscription = async () => {
//     try {
//       await axios.post('/api/payment/cancel-subscription');
//       toast.success('Subscription will be canceled at the end of the billing period');
//       fetchSubscription();
//     } catch (error) {
//       console.error('Failed to cancel subscription:', error);
//       toast.error('Failed to cancel subscription');
//     }
//   };

//   const getUsagePercentage = () => {
//     if (user?.plan === 'premium') return 0;
//     return ((user?.apiUsage?.monthly || 0) / 50) * 100;
//   };

//   const containerVariants = {
//     hidden: { opacity: 0 },
//     visible: {
//       opacity: 1,
//       transition: {
//         staggerChildren: 0.1
//       }
//     }
//   };

//   const itemVariants = {
//     hidden: { y: 20, opacity: 0 },
//     visible: {
//       y: 0,
//       opacity: 1
//     }
//   };

//   return (
//     <motion.div
//       variants={containerVariants}
//       initial="hidden"
//       animate="visible"
//     >
//       <Box>
//         <Typography variant="h4" fontWeight={600} mb={4}>
//           Profile Settings
//         </Typography>

//         <Grid container spacing={3}>
//           {/* Profile Information */}
//           <Grid item xs={12} md={6}>
//             <motion.div variants={itemVariants}>
//               <Card>
//                 <CardContent>
//                   <Typography variant="h6" fontWeight={600} mb={3}>
//                     Personal Information
//                   </Typography>
                  
//                   <Box display="flex" flexDirection="column" gap={2}>
//                     <TextField
//                       label="First Name"
//                       value={formData.firstName}
//                       onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
//                       fullWidth
//                     />
                    
//                     <TextField
//                       label="Last Name"
//                       value={formData.lastName}
//                       onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
//                       fullWidth
//                     />
                    
//                     <TextField
//                       label="Email"
//                       type="email"
//                       value={formData.email}
//                       onChange={(e) => setFormData({ ...formData, email: e.target.value })}
//                       fullWidth
//                     />
                    
//                     <Button
//                       variant="contained"
//                       onClick={handleProfileUpdate}
//                       disabled={loading}
//                       sx={{ mt: 2 }}
//                     >
//                       {loading ? <CircularProgress size={24} /> : 'Update Profile'}
//                     </Button>
//                   </Box>
//                 </CardContent>
//               </Card>
//             </motion.div>
//           </Grid>

//           {/* Account Settings */}
//           <Grid item xs={12} md={6}>
//             <motion.div variants={itemVariants}>
//               <Card>
//                 <CardContent>
//                   <Typography variant="h6" fontWeight={600} mb={3}>
//                     Account Settings
//                   </Typography>
                  
//                   <Box display="flex" flexDirection="column" gap={2}>
//                     <FormControlLabel
//                       control={
//                         <Switch
//                           checked={theme === 'dark'}
//                           onChange={toggleTheme}
//                         />
//                       }
//                       label="Dark Mode"
//                     />
                    
//                     <Divider sx={{ my: 2 }} />
                    
//                     <Box>
//                       <Typography variant="subtitle2" mb={1}>
//                         Current Plan
//                       </Typography>
//                       <Chip
//                         label={user?.plan === 'premium' ? 'Premium' : 'Free'}
//                         color={user?.plan === 'premium' ? 'primary' : 'default'}
//                         sx={{ mb: 2 }}
//                       />
                      
//                       {user?.plan === 'free' && (
//                         <Box>
//                           <Typography variant="body2" color="text.secondary" mb={1}>
//                             Monthly Usage: {user?.apiUsage?.monthly || 0} / 50
//                           </Typography>
//                           <LinearProgress
//                             variant="determinate"
//                             value={getUsagePercentage()}
//                             sx={{ mb: 2 }}
//                           />
//                           <Button
//                             variant="outlined"
//                             size="small"
//                             onClick={() => window.location.href = '/pricing'}
//                           >
//                             Upgrade to Premium
//                           </Button>
//                         </Box>
//                       )}
//                     </Box>
//                   </Box>
//                 </CardContent>
//               </Card>
//             </motion.div>
//           </Grid>

//           {/* Password Change */}
//           <Grid item xs={12} md={6}>
//             <motion.div variants={itemVariants}>
//               <Card>
//                 <CardContent>
//                   <Typography variant="h6" fontWeight={600} mb={3}>
//                     Change Password
//                   </Typography>
                  
//                   <Box display="flex" flexDirection="column" gap={2}>
//                     <TextField
//                       label="Current Password"
//                       type="password"
//                       value={passwordData.currentPassword}
//                       onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
//                       fullWidth
//                     />
                    
//                     <TextField
//                       label="New Password"
//                       type="password"
//                       value={passwordData.newPassword}
//                       onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
//                       fullWidth
//                     />
                    
//                     <TextField
//                       label="Confirm New Password"
//                       type="password"
//                       value={passwordData.confirmPassword}
//                       onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
//                       fullWidth
//                     />
                    
//                     <Button
//                       variant="contained"
//                       onClick={handlePasswordChange}
//                       disabled={loading}
//                       sx={{ mt: 2 }}
//                     >
//                       {loading ? <CircularProgress size={24} /> : 'Change Password'}
//                     </Button>
//                   </Box>
//                 </CardContent>
//               </Card>
//             </motion.div>
//           </Grid>

//           {/* Subscription Details */}
//           {user?.plan === 'premium' && subscription && (
//             <Grid item xs={12} md={6}>
//               <motion.div variants={itemVariants}>
//                 <Card>
//                   <CardContent>
//                     <Typography variant="h6" fontWeight={600} mb={3}>
//                       Subscription Details
//                     </Typography>
                    
//                     <Box>
//                       <Typography variant="body2" color="text.secondary" mb={1}>
//                         Status: {subscription.subscription?.status || 'Active'}
//                       </Typography>
                      
//                       <Typography variant="body2" color="text.secondary" mb={1}>
//                         Total Usage: {user?.apiUsage?.total || 0} requests
//                       </Typography>
                      
//                       {subscription.subscription?.cancel_at_period_end ? (
//                         <Alert severity="warning" sx={{ mt: 2 }}>
//                           Your subscription will be canceled at the end of the billing period.
//                         </Alert>
//                       ) : (
//                         <Button 
//                           variant="outlined"
//                           color="error"
//                           onClick={cancelSubscription}
//                           sx={{ mt: 2 }}
//                         >
//                           Cancel Subscription
//                         </Button>
//                       )}
//                     </Box>
//                   </CardContent>
//                 </Card>
//               </motion.div>
//             </Grid>
//           )}

//           {/* Usage Statistics */}
//           <Grid item xs={12}>
//             <motion.div variants={itemVariants}>
//               <Card>
//                 <CardContent>
//                   <Typography variant="h6" fontWeight={600} mb={3}>
//                     Usage Statistics
//                   </Typography>
                  
//                   <Grid container spacing={3}>
//                     <Grid item xs={12} sm={4}>
//                       <Box textAlign="center" p={2}>
//                         <Typography variant="h4" color="primary" fontWeight={600}>
//                           {user?.apiUsage?.total || 0}
//                         </Typography>
//                         <Typography variant="body2" color="text.secondary">
//                           Total Requests
//                         </Typography>
//                       </Box>
//                     </Grid>
                    
//                     <Grid item xs={12} sm={4}>
//                       <Box textAlign="center" p={2}>
//                         <Typography variant="h4" color="primary" fontWeight={600}>
//                           {user?.apiUsage?.monthly || 0}
//                         </Typography>
//                         <Typography variant="body2" color="text.secondary">
//                           This Month
//                         </Typography>
//                       </Box>
//                     </Grid>
                    
//                     <Grid item xs={12} sm={4}>
//                       <Box textAlign="center" p={2}>
//                         <Typography variant="h4" color="primary" fontWeight={600}>
//                           {user?.plan === 'premium' ? '∞' : Math.max(0, 50 - (user?.apiUsage?.monthly || 0))}
//                         </Typography>
//                         <Typography variant="body2" color="text.secondary">
//                           Remaining
//                         </Typography>
//                       </Box>
//                     </Grid>
//                   </Grid>
//                 </CardContent>
//               </Card>
//             </motion.div>
//           </Grid>
//         </Grid>
//       </Box>
//     </motion.div>
//   );
// };

// export default Profile;
import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Switch,
  FormControlLabel,
  Divider,
  Alert,
  CircularProgress,
  Chip,
  LinearProgress,
  useTheme,
  alpha,
  IconButton,
  InputAdornment,
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useCustomTheme } from '../context/ThemeContext';
import axios from '../config/axios';
import toast from 'react-hot-toast';
import BrainNetworkBackground from './BrainNetworkBackground';

// Glass-style card for consistent look
const GlassCard = ({ children, variants }) => {
  const theme = useTheme();
  return (
    <motion.div variants={variants} style={{ height: '100%' }}>
      <Card
        elevation={0}
        sx={{
          height: '100%',
          backgroundColor: alpha(theme.palette.background.paper, 0.7),
          backdropFilter: 'blur(12px)',
          border: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
          borderRadius: 4,
        }}
      >
        {children}
      </Card>
    </motion.div>
  );
};

const Profile = () => {
  const [loading, setLoading] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [formData, setFormData] = useState({ firstName: '', lastName: '', email: '' });
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  // State for password visibility toggles
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { user, updateUser } = useAuth();
  const { theme, toggleTheme } = useCustomTheme();
  const muiTheme = useTheme();

  const fetchSubscription = useCallback(async () => {
    try {
      if (user?.plan === 'premium') {
        const response = await axios.get('/api/payment/subscription');
        setSubscription(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch subscription:', error);
    }
  }, [user?.plan]);

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
      });
      fetchSubscription();
    }
  }, [user, fetchSubscription]);

  const handleProfileUpdate = async () => {
    setLoading(true);
    try {
      const response = await axios.patch('/api/user/profile', formData);
      updateUser(response.data);
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error('Profile update failed:', error);
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await axios.patch('/api/user/password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully');
    } catch (error) {
      console.error('Password update failed:', error);
      toast.error(error.response?.data?.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  const cancelSubscription = async () => {
    if (window.confirm('Are you sure you want to cancel your subscription? This action cannot be undone.')) {
        try {
            await axios.post('/api/payment/cancel-subscription');
            toast.success('Subscription will be canceled at the end of the billing period');
            fetchSubscription();
        } catch (error) {
            console.error('Failed to cancel subscription:', error);
            toast.error('Failed to cancel subscription');
        }
    }
  };

  const getUsagePercentage = () => {
    if (user?.plan === 'premium') return 0;
    return ((user?.apiUsage?.monthly || 0) / 50) * 100;
  };

  const gradientButtonStyle = {
    py: 1.5,
    background: `linear-gradient(45deg, ${muiTheme.palette.primary.main}, ${muiTheme.palette.secondary.main})`,
    boxShadow: `0 0 20px ${alpha(muiTheme.palette.primary.main, 0.5)}`,
    transition: 'transform 0.2s ease-in-out',
    '&:hover': {
      transform: 'scale(1.02)',
      boxShadow: `0 0 30px ${alpha(muiTheme.palette.secondary.main, 0.6)}`,
    },
  };

  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
  const itemVariants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1 } };

  return (
    <Box sx={{ position: 'relative' }}>
      <BrainNetworkBackground />
      <Box sx={{ position: 'relative', zIndex: 1, p: { xs: 2, md: 3 } }}>
        <motion.div variants={containerVariants} initial="hidden" animate="visible">
          <Typography
            variant="h4"
            fontWeight={800}
            mb={4}
            sx={{
              background: `linear-gradient(45deg, ${muiTheme.palette.primary.main} 30%, ${muiTheme.palette.secondary.main} 90%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Profile Settings
          </Typography>

          <Grid container spacing={3}>
            {/* Profile Information */}
            <Grid item xs={12} md={6}>
              <GlassCard variants={itemVariants}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" fontWeight={600} mb={3}>Personal Information</Typography>
                  <Box display="flex" flexDirection="column" gap={2.5}>
                    <TextField label="First Name" value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} fullWidth />
                    <TextField label="Last Name" value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} fullWidth />
                    <TextField label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} fullWidth />
                    <Button variant="contained" onClick={handleProfileUpdate} disabled={loading} sx={{ ...gradientButtonStyle, mt: 2 }}>
                      {loading ? <CircularProgress size={24} color="inherit" /> : 'Update Profile'}
                    </Button>
                  </Box>
                </CardContent>
              </GlassCard>
            </Grid>

            {/* Account Settings */}
            <Grid item xs={12} md={6}>
              <GlassCard variants={itemVariants}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" fontWeight={600} mb={3}>Account Settings</Typography>
                  <Box display="flex" flexDirection="column" gap={2}>
                    <FormControlLabel control={<Switch checked={theme === 'dark'} onChange={toggleTheme} />} label="Dark Mode" />
                    <Divider sx={{ my: 2, borderColor: alpha(muiTheme.palette.divider, 0.1) }} />
                    <Box>
                      <Typography variant="subtitle2" mb={1}>Current Plan</Typography>
                      <Chip label={user?.plan === 'premium' ? 'Premium' : 'Free'} color={user?.plan === 'premium' ? 'primary' : 'default'} sx={{ mb: 2 }} />
                      {user?.plan === 'free' && (
                        <Box>
                          <Typography variant="body2" color="text.secondary" mb={1}>Monthly Usage: {user?.apiUsage?.monthly || 0} / 50</Typography>
                          <LinearProgress variant="determinate" value={getUsagePercentage()} sx={{ mb: 2, borderRadius: 1, height: 6 }} />
                          <Button variant="outlined" size="small" href='/pricing'>Upgrade to Premium</Button>
                        </Box>
                      )}
                    </Box>
                  </Box>
                </CardContent>
              </GlassCard>
            </Grid>

            {/* Password Change */}
            <Grid item xs={12} md={6}>
              <GlassCard variants={itemVariants}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" fontWeight={600} mb={3}>
                    Change Password
                  </Typography>
                  <Box display="flex" flexDirection="column" gap={2.5}>
                    <TextField
                      label="Current Password"
                      type={showCurrentPassword ? "text" : "password"}
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      fullWidth
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowCurrentPassword(!showCurrentPassword)} edge="end">
                              {showCurrentPassword ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      label="New Password"
                      type={showNewPassword ? "text" : "password"}
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      fullWidth
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowNewPassword(!showNewPassword)} edge="end">
                              {showNewPassword ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      label="Confirm New Password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      fullWidth
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)} edge="end">
                              {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                    <Button
                      variant="contained"
                      onClick={handlePasswordChange}
                      disabled={loading}
                      sx={{ ...gradientButtonStyle, mt: 2 }}
                    >
                      {loading ? <CircularProgress size={24} color="inherit" /> : "Change Password"}
                    </Button>
                  </Box>
                </CardContent>
              </GlassCard>
            </Grid>

            {/* Subscription Details */}
            {user?.plan === 'premium' && subscription && (
              <Grid item xs={12} md={6}>
                <GlassCard variants={itemVariants}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" fontWeight={600} mb={3}>Subscription Details</Typography>
                    <Box>
                      <Typography variant="body2" color="text.secondary" mb={1}>Status: <Chip label={subscription.subscription?.status || 'Active'} color="success" size="small" sx={{ textTransform: 'capitalize' }} /></Typography>
                      <Typography variant="body2" color="text.secondary" mb={1}>Total Usage: {user?.apiUsage?.total || 0} requests</Typography>
                      {subscription.subscription?.cancel_at_period_end ? (
                        <Alert severity="warning" sx={{ mt: 2 }}>Your subscription will be canceled at the end of the billing period.</Alert>
                      ) : (
                        <Button variant="outlined" color="error" onClick={cancelSubscription} sx={{ mt: 2 }}>Cancel Subscription</Button>
                      )}
                    </Box>
                  </CardContent>
                </GlassCard>
              </Grid>
            )}

            {/* Usage Statistics */}
            <Grid item xs={12}>
              <GlassCard variants={itemVariants}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" fontWeight={600} mb={3}>Usage Statistics</Typography>
                  <Grid container spacing={3}>
                    <Grid item xs={12} sm={4}><Box textAlign="center" p={2}><Typography variant="h4" color="primary" fontWeight={600}>{user?.apiUsage?.total || 0}</Typography><Typography variant="body2" color="text.secondary">Total Requests</Typography></Box></Grid>
                    <Grid item xs={12} sm={4}><Box textAlign="center" p={2}><Typography variant="h4" color="primary" fontWeight={600}>{user?.apiUsage?.monthly || 0}</Typography><Typography variant="body2" color="text.secondary">This Month</Typography></Box></Grid>
                    <Grid item xs={12} sm={4}><Box textAlign="center" p={2}><Typography variant="h4" color="primary" fontWeight={600}>{user?.plan === 'premium' ? '∞' : Math.max(0, 50 - (user?.apiUsage?.monthly || 0))}</Typography><Typography variant="body2" color="text.secondary">Remaining</Typography></Box></Grid>
                  </Grid>
                </CardContent>
              </GlassCard>
            </Grid>
          </Grid>
        </motion.div>
      </Box>
    </Box>
  );
};

export default Profile;