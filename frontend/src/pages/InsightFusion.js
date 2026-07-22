// // src/pages/InsightFusion.jsx
// import React, { useState, useEffect, useCallback } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { useAuth } from '../context/AuthContext';
// import api, { generateAndSaveInsight } from '../services/api';
// import './InsightFusion.css';

// const InsightFusion = () => {
//   const { user } = useAuth();
//   const navigate = useNavigate();

//   const [files, setFiles] = useState([]);
//   const [insightHistory, setInsightHistory] = useState([]);
//   const [activeExplanation, setActiveExplanation] = useState(null);
//   const [activeChatId, setActiveChatId] = useState(null); // State for active chat
//   const [isLoading, setIsLoading] = useState(false);
//   const [error, setError] = useState('');

//   // Component-level guard: Redirect if user is not premium
//   useEffect(() => {
//     if (user && user.plan !== 'premium') {
//       console.warn('Access denied. Redirecting non-premium user from InsightFusion component.');
//       navigate('/dashboard', { replace: true });
//     }
//   }, [user, navigate]);

//   // Fetch previous saved insights
//   useEffect(() => {
//     // This check prevents an API call if we already know the user isn't premium
//     if (user?.plan !== 'premium') return;

//     const fetchHistory = async () => {
//       try {
//         const res = await api.get('/chat?tag=insight-report');
//         const history = res.data.map(chat => ({
//           ...chat,
//           explanation: chat.messages[1].content
//         }));
//         setInsightHistory(history);
//       } catch (err) {
//         console.error("Failed to fetch insight history:", err);
//         setError("Could not load past reports.");
//       }
//     };
//     fetchHistory();
//   }, [user]);

//   const handleFileChange = (e) => {
//     setFiles(Array.from(e.target.files));
//     setActiveExplanation(null);
//     setError('');
//   };

//   const handleGenerateInsight = useCallback(async () => {
//     if (files.length < 2) {
//       setError('Please upload at least two PDF files to compare.');
//       return;
//     }

//     setIsLoading(true);
//     setError('');
//     setActiveExplanation(null);

//     try {
//       const newSavedChat = await generateAndSaveInsight(files);
//       const explanation = newSavedChat.messages[1].content;

//       setActiveExplanation(explanation);
//       // Add the new chat to the top of the history
//       setInsightHistory(prev => [
//         { ...newSavedChat, explanation },
//         ...prev,
//       ]);
//       // Set the newly generated chat as active
//       setActiveChatId(newSavedChat._id); 
//       setFiles([]);
//     } catch (err) {
//       const errorMessage = err.response?.data?.message || 'An unexpected error occurred.';
//       setError(errorMessage);
//       console.error(err);
//     } finally {
//       setIsLoading(false);
//     }
//   }, [files]);

//   const viewExplanationFromHistory = (chat) => {
//     setActiveExplanation(chat.explanation);
//     setActiveChatId(chat._id); // Set the active chat ID on click
//   };

//   // Render nothing if the user is not premium (the redirect will handle it)
//   if (user?.plan !== 'premium') {
//     return null;
//   }

//   return (
//     <div className="insight-fusion-container">
//       <div className="main-content">
//         <h1>Multiple PDFs → Unified Insight</h1>
//         <p className="subtitle">Upload two or more research papers to generate a comparative analysis.</p>

//         <div className="upload-section">
//           <input
//             type="file"
//             multiple
//             accept=".pdf"
//             onChange={handleFileChange}
//             id="pdf-upload"
//             className="file-input"
//           />
//           <label htmlFor="pdf-upload" className="file-label">
//             {files.length > 0 ? `${files.length} file(s) selected` : 'Select PDFs'}
//           </label>
//           <button onClick={handleGenerateInsight} disabled={files.length < 2 || isLoading}>
//             {isLoading ? 'Generating...' : 'Generate & Save Insight'}
//           </button>
//         </div>

//         {error && <div className="error-message">{error}</div>}
//         {isLoading && <div className="loader">Analyzing and saving your insight...</div>}

//         {activeExplanation && <InsightExplanationDisplay explanation={activeExplanation} />}
//       </div>

//       <div className="history-sidebar">
//         <h3>History</h3>
//         {insightHistory.length === 0 && !isLoading && <p>No reports generated yet.</p>}
//         <ul>
//           {insightHistory.map(chat => (
//           <li 
//                 key={chat._id} 
//                 onClick={() => viewExplanationFromHistory(chat)}
//                 className={chat._id === activeChatId ? 'active' : ''}
//               >
//               <strong>{chat.title}</strong>
//               <span>{new Date(chat.createdAt).toLocaleDateString()}</span>
//             </li>
//           ))}
//         </ul>
//       </div>
//     </div>
//   );
// };

// const InsightExplanationDisplay = ({ explanation }) => (
//   <div className="insight-report">
//     <h2>Final AI Explanation</h2>
//     <div style={{ whiteSpace: 'pre-wrap' }}>{explanation}</div>
//   </div>
// );

// export default InsightFusion;
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  CircularProgress,
  Alert,
  useTheme,
  alpha,
  Divider,
} from '@mui/material';
import { UploadFile as UploadFileIcon, Insights as InsightsIcon } from '@mui/icons-material';
import { motion } from 'framer-motion';
import api, { generateAndSaveInsight } from '../services/api';

import BrainNetworkBackground from './BrainNetworkBackground';

const GlassCard = ({ children, sx = {} }) => {
  const theme = useTheme();
  return (
    <Card
      elevation={0}
      sx={{
        height: '100%',
        backgroundColor: alpha(theme.palette.background.paper, 0.7),
        backdropFilter: 'blur(12px)',
        border: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
        borderRadius: 4,
        ...sx,
      }}
    >
      {children}
    </Card>
  );
};

const InsightFusion = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();

  const [files, setFiles] = useState([]);
  const [insightHistory, setInsightHistory] = useState([]);
  const [activeExplanation, setActiveExplanation] = useState(null);
  const [activeChatId, setActiveChatId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user && user.plan !== 'premium') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (user?.plan !== 'premium') return;
    const fetchHistory = async () => {
      try {
        const res = await api.get('/chat?tag=insight-report');
        const history = res.data.chats.map(chat => ({
          ...chat,
          explanation: chat.messages[1]?.content || "Explanation not found.",
        }));
        setInsightHistory(history);
      } catch (err) {
        console.error("Failed to fetch insight history:", err);
        setError("Could not load past reports.");
      }
    };
    fetchHistory();
  }, [user]);

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.some(file => file.size > 10 * 1024 * 1024)) { // 10MB limit per file
        setError('One or more files exceed the 10MB size limit.');
        return;
    }
    setFiles(selectedFiles);
    setActiveExplanation(null);
    setError('');
  };

  const handleGenerateInsight = useCallback(async () => {
    if (files.length < 2) {
      setError('Please upload at least two PDF files to compare.');
      return;
    }
    setIsLoading(true);
    setError('');
    setActiveExplanation(null);
    try {
      const newSavedChat = await generateAndSaveInsight(files);
      const explanation = newSavedChat.messages[1].content;
      setActiveExplanation(explanation);
      setInsightHistory(prev => [{ ...newSavedChat, explanation }, ...prev]);
      setActiveChatId(newSavedChat._id);
      setFiles([]);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'An unexpected error occurred.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [files]);

  const viewExplanationFromHistory = (chat) => {
    setActiveExplanation(chat.explanation);
    setActiveChatId(chat._id);
  };

  const gradientButtonStyle = {
    py: 1.5, px: 4,
    background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
    boxShadow: `0 0 20px ${alpha(theme.palette.primary.main, 0.5)}`,
    transition: 'transform 0.2s ease-in-out',
    '&:hover': { transform: 'scale(1.02)', boxShadow: `0 0 30px ${alpha(theme.palette.secondary.main, 0.6)}` },
  };

  if (user?.plan !== 'premium') {
    return null; // Render nothing while redirecting
  }

  return (
    <Box sx={{ position: 'relative', minHeight: '100vh' }}>
      <BrainNetworkBackground />
      <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1, py: 4, height: 'calc(100vh - 64px)' /* Adjust based on nav height */}}>
        <Grid container spacing={4} sx={{ height: '100%' }}>
          {/* Main Content */}
          <Grid item xs={12} md={8} sx={{ display: 'flex', flexDirection: 'column' }}>
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
              <Typography variant="h4" fontWeight={800} align="center" sx={{
                  background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
              }}>
                Multiple PDFs → Unified Insight
              </Typography>
              <Typography color="text.secondary" align="center" mb={4}>
                Upload two or more research papers to generate a comparative analysis.
              </Typography>

              <GlassCard>
                <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <Button component="label" variant="outlined" startIcon={<UploadFileIcon />}>
                    {files.length > 0 ? `${files.length} file(s) selected` : 'Select PDFs'}
                    <input type="file" hidden multiple accept=".pdf" onChange={handleFileChange} />
                  </Button>
                  <Button onClick={handleGenerateInsight} disabled={files.length < 2 || isLoading} sx={gradientButtonStyle} startIcon={<InsightsIcon />}>
                    {isLoading ? 'Generating...' : 'Generate & Save Insight'}
                  </Button>
                </CardContent>
              </GlassCard>
            </motion.div>

            <Box sx={{ flexGrow: 1, mt: 3, overflowY: 'auto' }}>
              {isLoading && (
                <Box textAlign="center" py={5}>
                  <CircularProgress />
                  <Typography variant="h6" mt={2} color="text.secondary">
                    Analyzing documents and generating your report...
                  </Typography>
                </Box>
              )}
              {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
              {activeExplanation && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <GlassCard sx={{ mt: 2 }}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="h5" fontWeight={600} mb={2}>Synthesized Insight Report</Typography>
                      <Divider sx={{ mb: 2, borderColor: alpha(theme.palette.divider, 0.1) }}/>
                      <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                        {activeExplanation}
                      </Typography>
                    </CardContent>
                  </GlassCard>
                </motion.div>
              )}
            </Box>
          </Grid>

          {/* History Sidebar */}
          <Grid item xs={12} md={4} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <GlassCard sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
                <Typography variant="h6" fontWeight={600} mb={1}>
                  Insight History
                </Typography>
                <Divider sx={{ mb: 1, borderColor: alpha(theme.palette.divider, 0.1) }}/>
                <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
                  {insightHistory.length > 0 ? (
                    <List disablePadding>
                      {insightHistory.map(chat => (
                        <ListItem key={chat._id} disablePadding sx={{ my: 0.5 }}>
                          <ListItemButton
                            selected={chat._id === activeChatId}
                            onClick={() => viewExplanationFromHistory(chat)}
                            sx={{ borderRadius: 2 }}
                          >
                            <ListItemText
                              primary={chat.title}
                              secondary={new Date(chat.createdAt).toLocaleDateString()}
                              primaryTypographyProps={{ fontWeight: 500, noWrap: true }}
                            />
                          </ListItemButton>
                        </ListItem>
                      ))}
                    </List>
                  ) : (
                    <Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
                      No reports generated yet.
                    </Typography>
                  )}
                </Box>
              </CardContent>
            </GlassCard>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default InsightFusion;