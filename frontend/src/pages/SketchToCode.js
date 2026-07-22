// import React, { useState, useMemo } from 'react';
// import Editor from 'react-simple-code-editor';
// import { highlight, languages } from 'prismjs/components/prism-core';
// import 'prismjs/components/prism-clike';
// import 'prismjs/components/prism-javascript';
// import 'prismjs/components/prism-css';
// import 'prismjs/components/prism-markup';
// import 'prismjs/themes/prism-dark.css'; // Dark theme for the editor
// import { uploadSketch } from '../services/sketchApi';
// import './SketchToCode.css'; // We will create this file for styling

// const SketchToCode = () => {
//     const [file, setFile] = useState(null);
//     const [previewUrl, setPreviewUrl] = useState('');
//     const [generatedCode, setGeneratedCode] = useState(null);
//     const [isLoading, setIsLoading] = useState(false);
//     const [error, setError] = useState('');

//     const handleFileChange = (e) => {
//         const selectedFile = e.target.files[0];
//         if (selectedFile) {
//             setFile(selectedFile);
//             setPreviewUrl(URL.createObjectURL(selectedFile));
//             setGeneratedCode(null); // Reset previous results
//             setError('');
//         }
//     };

//     const handleSubmit = async (e) => {
//         e.preventDefault();
//         if (!file) {
//             setError('Please upload a sketch image first.');
//             return;
//         }

//         setIsLoading(true);
//         setError('');

//         try {
//             const code = await uploadSketch(file);
//             setGeneratedCode(code);
//         } catch (err) {
//             setError(err.message);
//         } finally {
//             setIsLoading(false);
//         }
//     };

//     const livePreviewSrcDoc = useMemo(() => {
//         if (!generatedCode) return '';
//         return `
//             <html>
//                 <head>
//                     <style>${generatedCode.css}</style>
//                 </head>
//                 <body>
//                     ${generatedCode.html}
//                     <script>${generatedCode.js}</script>
//                 </body>
//             </html>
//         `;
//     }, [generatedCode]);

//     return (
//         <div className="sketch-container">
//             <header className="sketch-header">
//                 <h1>NeuroSyn Sketch-to-Code</h1>
//                 <p>Upload a UI sketch and let AI turn it into code.</p>
//             </header>

//             <div className="upload-section">
//                 <form onSubmit={handleSubmit}>
//                     <input type="file" id="file-upload" accept="image/png, image/jpeg" onChange={handleFileChange} />
//                     <label htmlFor="file-upload" className="file-upload-label">
//                         {file ? file.name : 'Choose an Image'}
//                     </label>
//                     <button type="submit" disabled={isLoading || !file}>
//                         {isLoading ? 'Generating Code...' : 'Generate Code'}
//                     </button>
//                 </form>
//                 {previewUrl && <img src={previewUrl} alt="Sketch Preview" className="sketch-preview" />}
//                 {error && <p className="error-message">{error}</p>}
//             </div>

//             {isLoading && (
//                  <div className="loading-spinner">
//                     <div className="spinner"></div>
//                     <p>NeuroSyn is thinking...</p>
//                  </div>
//             )}

//             {generatedCode && (
//                 <div className="results-section">
//                     <div className="result-pane">
//                         <h2>Live Preview</h2>
//                         <iframe srcDoc={livePreviewSrcDoc} title="Live Preview" className="live-preview" sandbox="allow-scripts" />
//                     </div>
//                     <div className="result-pane">
//                         <h2>HTML</h2>
//                         <Editor
//                             value={generatedCode.html}
//                             onValueChange={() => {}} // Read-only
//                             highlight={(code) => highlight(code, languages.markup)}
//                             padding={10}
//                             className="code-editor"
//                         />
//                     </div>
//                     <div className="result-pane">
//                         <h2>CSS</h2>
//                         <Editor
//                             value={generatedCode.css}
//                             onValueChange={() => {}}
//                             highlight={(code) => highlight(code, languages.css)}
//                             padding={10}
//                             className="code-editor"
//                         />
//                     </div>
//                      <div className="result-pane">
//                         <h2>JavaScript</h2>
//                         <Editor
//                             value={generatedCode.js}
//                             onValueChange={() => {}}
//                             highlight={(code) => highlight(code, languages.js)}
//                             padding={10}
//                             className="code-editor"
//                         />
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };

// export default SketchToCode;
import React, { useState, useMemo } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  useTheme,
  alpha,
} from '@mui/material';
import { motion } from 'framer-motion';
import { UploadFile as UploadFileIcon, AutoFixHigh as GenerateIcon } from '@mui/icons-material';
import Editor from 'react-simple-code-editor';
import { highlight, languages } from 'prismjs/components/prism-core';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-markup';
import 'prismjs/themes/prism-dark.css'; // Editor theme
import { uploadSketch } from '../services/sketchApi'; // Assuming this service exists and works

// Import your animated background
import BrainNetworkBackground from './BrainNetworkBackground';

// Self-contained GlassCard component for styling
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

const SketchToCode = () => {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [generatedCode, setGeneratedCode] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const theme = useTheme();

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.size > 5 * 1024 * 1024) { // 5MB limit
        setError('File size cannot exceed 5MB.');
        return;
      }
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setGeneratedCode(null);
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please upload a sketch image first.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const code = await uploadSketch(file);
      setGeneratedCode(code);
    } catch (err) {
      setError(err.message || 'An unknown error occurred during generation.');
    } finally {
      setIsLoading(false);
    }
  };

  const livePreviewSrcDoc = useMemo(() => {
    if (!generatedCode) return '';
    return `
      <html>
        <head>
          <style>${generatedCode.css}</style>
        </head>
        <body>
          ${generatedCode.html}
          <script>${generatedCode.js}</script>
        </body>
      </html>
    `;
  }, [generatedCode]);

  const gradientButtonStyle = {
    py: 1.5,
    px: 4,
    background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
    boxShadow: `0 0 20px ${alpha(theme.palette.primary.main, 0.5)}`,
    transition: 'transform 0.2s ease-in-out',
    '&:hover': { transform: 'scale(1.02)', boxShadow: `0 0 30px ${alpha(theme.palette.secondary.main, 0.6)}` },
  };

  return (
    <Box sx={{ position: 'relative', minHeight: '100vh' }}>
      <BrainNetworkBackground />
      <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1, py: 4 }}>
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <Box textAlign="center" mb={4}>
            <Typography variant="h4" fontWeight={800} sx={{
              background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              NeuroSyn Sketch-to-Code
            </Typography>
            <Typography variant="body1" color="text.secondary" mt={1}>
              Upload a UI sketch and let AI turn it into responsive code.
            </Typography>
          </Box>

          <GlassCard sx={{ p: { xs: 2, md: 4 }, textAlign: 'center' }}>
            <Box component="form" onSubmit={handleSubmit}>
              <Button component="label" variant="outlined" startIcon={<UploadFileIcon />}>
                {file ? file.name : 'Choose an Image'}
                <input type="file" hidden accept="image/png, image/jpeg" onChange={handleFileChange} />
              </Button>
              <Button type="submit" disabled={isLoading || !file} sx={{ ...gradientButtonStyle, ml: 2 }}>
                <GenerateIcon sx={{ mr: 1 }} />
                {isLoading ? 'Generating...' : 'Generate Code'}
              </Button>
            </Box>

            {previewUrl && (
              <Box mt={3} display="flex" justifyContent="center">
                <Box
                  component="img"
                  src={previewUrl}
                  alt="Sketch Preview"
                  sx={{
                    maxWidth: '100%',
                    maxHeight: '250px',
                    borderRadius: 2,
                    border: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  }}
                />
              </Box>
            )}
          </GlassCard>
        </motion.div>

        {isLoading && (
          <Box textAlign="center" py={5}>
            <CircularProgress />
            <Typography variant="h6" mt={2} color="text.secondary">
              NeuroSyn is analyzing your sketch...
            </Typography>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mt: 3 }}>
            {error}
          </Alert>
        )}

        {generatedCode && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.5 }}>
            <Grid container spacing={3} mt={2}>
              <Grid item xs={12}>
                <GlassCard>
                  <CardContent>
                    <Typography variant="h6" mb={1}>Live Preview</Typography>
                    <Box sx={{ height: 500, width: '100%', borderRadius: 2, overflow: 'hidden', border: `1px solid ${alpha(theme.palette.divider, 0.2)}` }}>
                      <iframe srcDoc={livePreviewSrcDoc} title="Live Preview" sandbox="allow-scripts" style={{ width: '100%', height: '100%', border: 'none', backgroundColor: '#ffffff' }} />
                    </Box>
                  </CardContent>
                </GlassCard>
              </Grid>
              {['html', 'css', 'js'].map((lang) => (
                <Grid item xs={12} lg={4} key={lang}>
                  <GlassCard>
                    <CardContent>
                      <Typography variant="h6" mb={1} sx={{ textTransform: 'uppercase' }}>{lang}</Typography>
                      <Box sx={{
                        height: 400,
                        overflow: 'auto',
                        borderRadius: 2,
                        '& .prism-editor-wrapper': {
                          backgroundColor: '#1E1E1E !important', // Match dark theme editor
                        },
                        '& textarea, & pre': {
                          fontSize: '0.875rem !important',
                          fontFamily: "'Fira Code', 'Menlo', monospace",
                        },
                      }}>
                        <Editor
                          value={generatedCode[lang]}
                          onValueChange={() => {}} // Read-only
                          highlight={(code) => highlight(code, languages[lang] || languages.clike)}
                          padding={10}
                          className="prism-editor-wrapper"
                        />
                      </Box>
                    </CardContent>
                  </GlassCard>
                </Grid>
              ))}
            </Grid>
          </motion.div>
        )}
      </Container>
    </Box>
  );
};

export default SketchToCode;