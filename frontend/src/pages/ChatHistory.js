// // src/pages/ChatHistory.js

// import React, { useState, useEffect, useCallback } from 'react';
// import {
//   Box,
//   Container,
//   Card,
//   CardContent,
//   Typography,
//   Button,
//   LinearProgress,
//   IconButton,
//   List,
//   ListItem,
//   ListItemText,
//   ListItemSecondaryAction,
//   Divider,
// } from '@mui/material';
// import {
//   ArrowBack,
//   Delete,
//   Chat as ChatIcon,
//   Add,
// } from '@mui/icons-material';
// import { useNavigate } from 'react-router-dom';
// import { format } from 'date-fns';
// import toast from 'react-hot-toast';
// import axios from 'axios';

// const ChatHistory = () => {
//   const [chats, setChats] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [hasMore, setHasMore] = useState(true);
//   const [page, setPage] = useState(1);
//   const navigate = useNavigate();

//   const fetchChats = useCallback(async (pageNum = 1) => {
//     setLoading(true);
//     try {
//       const token = localStorage.getItem('token');
//       if (!token) {
//         toast.error('No auth token found');
//         navigate('/login');
//         return;
//       }
      
//       // Fetch chats with pagination
//       const response = await axios.get('/api/chat', {
//         headers: { Authorization: `Bearer ${token}` },
//         params: {
//           page: pageNum,
//           limit: 50 // Request more chats per page
//         }
//       });
      
//       if (pageNum === 1) {
//         // First page, replace all chats
//         setChats(response.data.chats || response.data);
//       } else {
//         // Subsequent pages, append to existing chats
//         setChats(prevChats => [...prevChats, ...(response.data.chats || response.data)]);
//       }
      
//       // Check if there are more chats to load
//       if (response.data.chats && response.data.chats.length < 50) {
//         setHasMore(false);
//       } else if (response.data.length < 50) {
//         setHasMore(false);
//       } else {
//         setHasMore(true);
//       }

//     } catch (error) {
//       console.error('❌ Fetch error:', error);
//       toast.error('Failed to load chat history');
//     } finally {
//       setLoading(false);
//     }
//   }, [navigate]);

//   useEffect(() => {
//     fetchChats(1);
//     setPage(1);
//   }, [fetchChats]);

//   const handleLoadMore = () => {
//     const nextPage = page + 1;
//     setPage(nextPage);
//     fetchChats(nextPage);
//   };

//   const handleDeleteChat = async (chatId) => {
//     try {
//       const token = localStorage.getItem('token');
//       await axios.delete(`/api/chat/${chatId}`, {
//         headers: { Authorization: `Bearer ${token}` },
//       });
//       setChats((prevChats) => prevChats.filter((chat) => chat._id !== chatId));
//       toast.success('Chat deleted successfully');
//     } catch (error) {
//       console.error('Failed to delete chat:', error.message);
//       toast.error('Failed to delete chat');
//     }
//   };
  
//   const handleNewChat = async () => {
//     try {
//       const token = localStorage.getItem('token');
//       const response = await axios.post('/api/chat', { title: 'New Chat' }, { headers: { Authorization: `Bearer ${token}` } });
//       if (response.data?._id) {
//         navigate(`/chat/${response.data._id}`);
//       }
//     } catch (error) {
//       toast.error('Failed to create new chat');
//     }
//   };

//   return (
//     <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
//       <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
//         <Typography variant="h4" fontWeight={600}>
//           Chat History
//         </Typography>
//         <Button
//           variant="outlined"
//           onClick={() => navigate('/')}
//           startIcon={<ArrowBack />}
//         >
//           Back to Dashboard
//         </Button>
//       </Box>

//       <Card>
//         <CardContent>
//           {loading && page === 1 ? (
//             <LinearProgress />
//           ) : chats.length === 0 ? (
//             <Box textAlign="center" py={5}>
//               <ChatIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
//               <Typography variant="h6" color="text.secondary">
//                 You have no saved chats.
//               </Typography>
//                <Button sx={{mt: 2}} variant="contained" onClick={handleNewChat} startIcon={<Add />}>
//                   Start Your First Chat
//                </Button>
//             </Box>
//           ) : (
//             <>
//               <List>
//                 {chats.map((chat, index) => (
//                   <React.Fragment key={chat._id}>
//                     <ListItem
//                       button
//                       onClick={() => navigate(`/chat/${chat._id}`)}
//                       sx={{ borderRadius: 1, '&:hover': { backgroundColor: 'action.hover' } }}
//                     >
//                       <ListItemText
//                         primary={chat.title}
//                         secondary={`Updated: ${format(new Date(chat.updatedAt), 'MMM d, yyyy HH:mm')}`}
//                       />
//                       <ListItemSecondaryAction>
//                         <IconButton
//                           edge="end"
//                           aria-label={`Delete chat titled ${chat.title}`}
//                           onClick={(e) => {
//                             e.stopPropagation();
//                             handleDeleteChat(chat._id);
//                           }}
//                         >
//                           <Delete />
//                         </IconButton>
//                       </ListItemSecondaryAction>
//                     </ListItem>
//                     {index < chats.length - 1 && <Divider />}
//                   </React.Fragment>
//                 ))}
//               </List>
              
//               {hasMore && (
//                 <Box display="flex" justifyContent="center" mt={2}>
//                   <Button 
//                     variant="outlined" 
//                     onClick={handleLoadMore}
//                     disabled={loading}
//                   >
//                     {loading ? 'Loading...' : 'Load More Chats'}
//                   </Button>
//                 </Box>
//               )}
//             </>
//           )}
//         </CardContent>
//       </Card>
//     </Container>
//   );
// };

// export default ChatHistory;
import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  LinearProgress,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Divider,
  useTheme,
  alpha,
  Tooltip,
  TextField,
  InputAdornment,
} from '@mui/material';
import {
  ArrowBack,
  Delete,
  Forum as ForumIcon,
  Add,
  Search as SearchIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import axios from '../config/axios';
import { motion } from 'framer-motion';

import BrainNetworkBackground from './BrainNetworkBackground';

const GlassCard = ({ children }) => {
  const theme = useTheme();
  return (
    <Card
      elevation={0}
      sx={{
        backgroundColor: alpha(theme.palette.background.paper, 0.7),
        backdropFilter: 'blur(12px)',
        border: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
        borderRadius: 4,
      }}
    >
      {children}
    </Card>
  );
};

const ChatHistory = () => {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const theme = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  // Debounce the search input
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 500); // 500ms delay

    return () => {
      clearTimeout(timerId);
    };
  }, [searchQuery]);

  const fetchChats = useCallback(async (pageNum = 1, query = '') => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Authentication error.');
        navigate('/login');
        return;
      }
      const response = await axios.get('/api/chat', {
        headers: { Authorization: `Bearer ${token}` },
        params: { 
            page: pageNum, 
            limit: 20,
            search: query, // Pass search query to API
        },
      });
      // The backend now returns a structured object
      const fetchedChats = response.data.chats || [];
      setChats(prev => (pageNum === 1 ? fetchedChats : [...prev, ...fetchedChats]));
      setHasMore(fetchedChats.length === 20);
    } catch (error) {
      console.error('❌ Fetch error:', error);
      toast.error('Failed to load chat history');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  // Re-fetch when the debounced query changes
  useEffect(() => {
    setPage(1); // Reset page to 1 for new search
    fetchChats(1, debouncedQuery);
  }, [debouncedQuery, fetchChats]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchChats(nextPage, debouncedQuery);
  };

  const handleDeleteChat = async (chatId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`/api/chat/${chatId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setChats((prevChats) => prevChats.filter((chat) => chat._id !== chatId));
      toast.success('Chat deleted successfully');
    } catch (error) {
      console.error('Failed to delete chat:', error.message);
      toast.error('Failed to delete chat');
    }
  };
  
  const handleNewChat = () => navigate('/chat');

  const gradientButtonStyle = {
    py: 1.5,
    background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
    boxShadow: `0 0 20px ${alpha(theme.palette.primary.main, 0.5)}`,
    transition: 'transform 0.2s ease-in-out',
    '&:hover': { transform: 'scale(1.02)', boxShadow: `0 0 30px ${alpha(theme.palette.secondary.main, 0.6)}` },
  };

  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } };
  const itemVariants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1 } };

  return (
    <Box sx={{ position: 'relative', minHeight: '100vh' }}>
        <BrainNetworkBackground />
        <Container maxWidth="md" sx={{ position: 'relative', zIndex: 1, py: 4 }}>
            <motion.div initial="hidden" animate="visible" variants={containerVariants}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                    <Typography variant="h4" fontWeight={800} sx={{
                        background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                    }}>
                    Chat History
                    </Typography>
                    <Button
                        variant="outlined"
                        onClick={() => navigate('/dashboard')}
                        startIcon={<ArrowBack />}
                    >
                        Back to Dashboard
                    </Button>
                </Box>

                <GlassCard>
                    <CardContent sx={{ p: { xs: 1, sm: 2 } }}>
                        <Box sx={{ p: 2 }}>
                            <TextField
                                fullWidth
                                variant="outlined"
                                placeholder="Search chats by title..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon color="action" />
                                        </InputAdornment>
                                    ),
                                    endAdornment: searchQuery && (
                                        <InputAdornment position="end">
                                            <IconButton onClick={() => setSearchQuery('')} edge="end">
                                                <CloseIcon />
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Box>

                        {loading && page === 1 ? (
                            <LinearProgress />
                        ) : chats.length === 0 ? (
                            <Box textAlign="center" py={5}>
                                <ForumIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
                                <Typography variant="h6" color="text.secondary" mb={3}>
                                    {debouncedQuery ? `No chats found for "${debouncedQuery}"` : "You have no saved chats."}
                                </Typography>
                                {!debouncedQuery && (
                                    <Button sx={gradientButtonStyle} onClick={handleNewChat} startIcon={<Add />}>
                                        Start Your First Chat
                                    </Button>
                                )}
                            </Box>
                        ) : (
                            <>
                                <List component={motion.ul} variants={containerVariants}>
                                    {chats.map((chat, index) => (
                                    <motion.li key={chat._id} variants={itemVariants}>
                                        <ListItem
                                            button
                                            onClick={() => navigate(`/chat/${chat._id}`)}
                                            sx={{ my: 0.5, borderRadius: 2, borderLeft: '3px solid transparent', transition: 'all 0.2s ease', '&:hover': { backgroundColor: alpha(theme.palette.action.hover, 0.5), borderLeft: `3px solid ${theme.palette.primary.main}`, } }}
                                        >
                                            <ListItemText primary={<Typography fontWeight={500}>{chat.title}</Typography>} secondary={`Updated: ${format(new Date(chat.updatedAt), 'MMM d, yyyy, h:mm a')}`} />
                                            <Box sx={{ ml: 2 }}>
                                                <Tooltip title="Delete Chat">
                                                    <IconButton edge="end" onClick={(e) => { e.stopPropagation(); handleDeleteChat(chat._id); }} sx={{ '&:hover': { color: 'error.main' } }}>
                                                        <Delete />
                                                    </IconButton>
                                                </Tooltip>
                                            </Box>
                                        </ListItem>
                                        {index < chats.length - 1 && <Divider sx={{ my: 0.5, borderColor: alpha(theme.palette.divider, 0.1) }} />}
                                    </motion.li>
                                    ))}
                                </List>
                                
                                {hasMore && (
                                    <Box display="flex" justifyContent="center" mt={3}>
                                        <Button variant="outlined" onClick={handleLoadMore} disabled={loading}>
                                            {loading ? 'Loading...' : 'Load More'}
                                        </Button>
                                    </Box>
                                )}
                            </>
                        )}
                    </CardContent>
                </GlassCard>
            </motion.div>
        </Container>
    </Box>
  );
};

export default ChatHistory;