// import React, { createContext, useContext, useState, useEffect } from 'react';
// import axios from 'axios';
// import toast from 'react-hot-toast';

// const AuthContext = createContext();

// export const useAuth = () => {
//   const context = useContext(AuthContext);
//   if (!context) {
//     throw new Error('useAuth must be used within an AuthProvider');
//   }
//   return context;
// };

// export const AuthProvider = ({ children }) => {
//   const [user, setUser] = useState(null);
//   const [loading, setLoading] = useState(true);
//   useEffect(() => {
//     const initializeAuth = async () => {
//         const token = localStorage.getItem('token');
//         if (token) {
//             try {
//                 axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
//                 // Instead of /verify, we use the /me route to get the full, potentially upgraded, user object.
//                 const res = await axios.get('/api/user/me');
//                 setUser(res.data);
//             } catch (err) {
//                 // If the token is invalid or expired, log the user out.
//                 logout();
//             }
//         }
//         setLoading(false);
//     };

//     initializeAuth();
// // eslint-disable-next-line react-hooks/exhaustive-deps
// }, []);

//   const login = async (email, password) => {
//     try {
//         // Step 1: Standard login to get the token
//         const loginRes = await axios.post('/api/auth/login', { email, password });
//         const { token } = loginRes.data;

//         localStorage.setItem('token', token);
//         axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

//         // Step 2: CRITICAL - Immediately re-fetch the user profile.
//         // The backend's 'authenticate' middleware will run on this request
//         // and apply our special "developer premium" logic.
//         const profileRes = await axios.get('/api/user/me');
        
//         // Step 3: Set the user state with the "true" profile from the backend.
//         setUser(profileRes.data);

//         toast.success('Login successful!');
//         return true;
//     } catch (err) {
//         toast.error(err.response?.data?.message || 'Login failed');
//         // Clean up on failure
//         localStorage.removeItem('token');
//         delete axios.defaults.headers.common['Authorization'];
//         return false;
//     }
// };

//   const register = async (userData) => {
//     try {
//       const res = await axios.post('/api/auth/register', userData);
//       const { token, user } = res.data;

//       localStorage.setItem('token', token);
//       axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
//       setUser(user);
//       toast.success('Registration successful!');
//       return true;
//     } catch (err) {
//       toast.error(err.response?.data?.message || 'Registration failed');
//       return false;
//     }
//   };

//   const logout = () => {
//     localStorage.removeItem('token');
//     delete axios.defaults.headers.common['Authorization'];
//     setUser(null);
//     toast.success('Logged out');
//   };

//   const updateUser = (userData) => {
//     setUser(prev => ({ ...prev, ...userData }));
//   };

//   return (
//     <AuthContext.Provider
//       value={{
//         user,
//         login,
//         register,
//         logout,
//         updateUser,
//         loading
//       }}
//     >
//       {children}
//     </AuthContext.Provider>
//   );
// };
import React, { createContext, useContext, useState, useEffect } from 'react';
// Correct: Use your custom configured axios instance
import api from '../config/axios';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // +++ 1. CREATE A STATE FOR THE TOKEN +++
  // Initialize it directly from localStorage.
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

useEffect(() => {
  const initializeAuth = async () => {
    console.log("Auth initializing. Token:", token);

    if (token) {
      try {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const res = await api.get('/api/user/me');
        console.log("User fetched:", res.data);
        setUser(res.data);
      } catch (err) {
        console.error("Token invalid, logging out.", err.response?.data || err);
        logout();
      }
    }
    setLoading(false);
  };

  initializeAuth();
}, [token]);
 // This effect will re-run if the token ever changes.

  const login = async (email, password) => {
  try {
    const loginRes = await api.post('/api/auth/login', { email, password });
    const { token: userToken } = loginRes.data;
    
    console.log("🔑 Login response token:", userToken); // <--- ADD THIS

    if (!userToken) {
      console.error("❌ No token received from backend");
      toast.error("Login failed: No token");
      return false;
    }

    localStorage.setItem('token', userToken);
    console.log("📦 Saved token to localStorage:", localStorage.getItem('token')); // <--- ADD THIS

    api.defaults.headers.common['Authorization'] = `Bearer ${userToken}`;
    setToken(userToken); 
    
    const profileRes = await api.get('/api/user/me');
    setUser(profileRes.data);

    toast.success('Login successful!');
    return true;
  } catch (err) {
    console.error("Login error:", err.response?.data || err);
    logout(); 
    return false;
  }
};

  const register = async (userData) => {
    try {
      const res = await api.post('/api/auth/register', userData);
      const { token: userToken, user: newUser } = res.data; // Rename to avoid conflicts

      localStorage.setItem('token', userToken);
      api.defaults.headers.common['Authorization'] = `Bearer ${userToken}`;
      // +++ 2. UPDATE THE TOKEN STATE +++
      setToken(userToken);
      setUser(newUser);
      
      toast.success('Registration successful!');
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
    // +++ 2. UPDATE THE TOKEN STATE +++
    setToken(null); 
    setUser(null);
    toast.success('Logged out');
  };

  const updateUser = (userData) => {
    setUser(prev => ({ ...prev, ...userData }));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        // +++ 3. PROVIDE THE TOKEN TO ALL COMPONENTS +++
        token,
        isAuthenticated: !!token,
        login,
        register,
        logout,
        updateUser,
        loading
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
};