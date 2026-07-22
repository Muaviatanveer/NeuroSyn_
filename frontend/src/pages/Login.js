// import React, { useState } from 'react';
// import {
//   Box,
//   Container,
//   Paper,
//   TextField,
//   Button,
//   Typography,
//   Link,
//   Alert,
//   IconButton, 
//   InputAdornment,
// } from '@mui/material';
// import { Visibility, VisibilityOff } from '@mui/icons-material';
// import { motion } from 'framer-motion';
// import { useNavigate, Link as RouterLink } from 'react-router-dom';
// import { useAuth } from '../context/AuthContext';

// const Login = () => {
//   const [formData, setFormData] = useState({
//     email: '',
//     password: '',
//   });
//   const [showPassword, setShowPassword] = useState(false);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');

//   const navigate = useNavigate();
//   const { login } = useAuth();

//   const handleChange = (e) => {
//     setFormData({
//       ...formData,
//       [e.target.name]: e.target.value,
//     });
//     setError('');
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setError('');

//     const success = await login(formData.email, formData.password);
//     if (success) {
//       navigate('/dashboard');
//     } else {
//       setError('Invalid email or password');
//     }
//     setLoading(false);
//   };

//   return (
//     <Container component="main" maxWidth="sm">
//       <Box
//         sx={{
//           minHeight: '100vh',
//           display: 'flex',
//           flexDirection: 'column',
//           justifyContent: 'center',
//           py: 4,
//         }}
//       >
//         <motion.div
//           initial={{ opacity: 0, y: 20 }}
//           animate={{ opacity: 1, y: 0 }}
//           transition={{ duration: 0.6 }}
//         >
//           <Paper elevation={3} sx={{ p: 4 }}>
//             <Box textAlign="center" mb={4}>
//               <Typography variant="h4" component="h1" fontWeight={700} color="primary">
//                 🧠 NeuroSyn
//               </Typography>
//               <Typography variant="h5" component="h2" mt={2} mb={1}>
//                 Welcome Back
//               </Typography>
//               <Typography color="text.secondary">
//                 Sign in to access your AI assistant
//               </Typography>
//             </Box>

//             {error && (
//               <Alert severity="error" sx={{ mb: 3 }}>
//                 {error}
//               </Alert>
//             )}

//             <Box component="form" onSubmit={handleSubmit}>
//               <TextField
//                 fullWidth
//                 label="Email Address"
//                 name="email"
//                 type="email"
//                 value={formData.email}
//                 onChange={handleChange}
//                 required
//                 margin="normal"
//                 autoComplete="email"
//                 autoFocus
//               />
//               <TextField
//                 fullWidth
//                 label="Password"
//                 name="password"
//                 type={showPassword ? 'text' : 'password'}
//                 value={formData.password}
//                 onChange={handleChange}
//                 required
//                 margin="normal"
//                 autoComplete="current-password"
//                 InputProps={{
//                   endAdornment: (
//                     <InputAdornment position="end">
//                       <IconButton
//                         onClick={() => setShowPassword(!showPassword)}
//                         edge="end"
//                       >
//                         {showPassword ? <VisibilityOff /> : <Visibility />}
//                       </IconButton>
//                     </InputAdornment>
//                   ),
//                 }}
//               />

//               <Button
//                 type="submit"
//                 fullWidth
//                 variant="contained"
//                 sx={{ mt: 3, mb: 2, py: 1.5 }}
//                 disabled={loading}
//               >
//                 {loading ? 'Signing In...' : 'Sign In'}
//               </Button>

//               <Box textAlign="center">
//                 <Typography variant="body2">
//                   Don't have an account?{' '}
//                   <Link component={RouterLink} to="/register" color="primary">
//                     Sign up here
//                   </Link>
//                 </Typography>
//               </Box>
//             </Box>
//           </Paper>
//         </motion.div>
//       </Box>
//     </Container>
//   );
// };

// export default Login; 
import React, { useState } from 'react';
import {
  Box,
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Link,
  Alert,
  IconButton, 
  InputAdornment,
  useTheme, // Import useTheme
  alpha,     // Import alpha for transparency
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Assuming BrainNetworkBackground is in a sibling 'components' folder
// Adjust the path if your file structure is different.
import BrainNetworkBackground from './BrainNetworkBackground'; 

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const theme = useTheme(); // Hook to access theme properties
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const success = await login(formData.email, formData.password);
    if (success) {
      navigate('/dashboard');
    } else {
      setError('Invalid email or password');
    }
    setLoading(false);
  };

  return (
    <Box>
      <BrainNetworkBackground />
      <Container component="main" maxWidth="sm">
        <Box
          sx={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            py: 4,
            position: 'relative', // Ensure content is layered correctly
            zIndex: 1,
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {/* --- Style Enhancement: Glassmorphism Paper --- */}
            <Paper 
              elevation={0} // Elevation is handled by border and blur
              sx={{ 
                p: 4,
                backgroundColor: alpha(theme.palette.background.paper, 0.7),
                backdropFilter: 'blur(12px)',
                border: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
                borderRadius: 4,
              }}
            >
              <Box textAlign="center" mb={4}>
                {/* --- Style Enhancement: Gradient Title --- */}
                <Typography variant="h4" component="h1" fontWeight={800} sx={{
                    background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                }}>
                  🧠 NeuroSyn
                </Typography>
                <Typography variant="h5" component="h2" mt={2} mb={1}>
                  Welcome Back
                </Typography>
                <Typography color="text.secondary">
                  Sign in to access your AI assistant
                </Typography>
              </Box>

              {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {error}
                </Alert>
              )}

              <Box component="form" onSubmit={handleSubmit}>
                <TextField
                  fullWidth
                  label="Email Address"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  margin="normal"
                  autoComplete="email"
                  autoFocus
                />
                <TextField
                  fullWidth
                  label="Password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleChange}
                  required
                  margin="normal"
                  autoComplete="current-password"
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />

                {/* --- Style Enhancement: Gradient Button --- */}
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  sx={{ 
                    mt: 3, 
                    mb: 2, 
                    py: 1.5,
                    background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                    transition: 'transform 0.2s ease-in-out',
                    '&:hover': {
                        transform: 'scale(1.03)',
                    }
                  }}
                  disabled={loading}
                >
                  {loading ? 'Signing In...' : 'Sign In'}
                </Button>

                <Box textAlign="center">
                  <Typography variant="body2">
                    Don't have an account?{' '}
                    <Link component={RouterLink} to="/register" color="primary">
                      Sign up here
                    </Link>
                  </Typography>
                </Box>
              </Box>
            </Paper>
          </motion.div>
        </Box>
      </Container>
    </Box>
  );
};

export default Login;