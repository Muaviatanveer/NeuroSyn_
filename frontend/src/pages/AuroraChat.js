// import React, { useState, useEffect, useRef, useCallback } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';
// import toast from 'react-hot-toast';
// import { useAuth } from '../context/AuthContext';
// import { useDropzone } from 'react-dropzone';
// import { saveAs } from 'file-saver';
// import api, { analyzeDocumentStream } from '../config/axios';
// import ReactMarkdown from 'react-markdown';
// import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
// import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
// import { motion, AnimatePresence } from 'framer-motion';

// import { useModel } from '../context/ModelContext';
// import ModelSelector from '../components/ModelSelector';

// // --- Material-UI Components ---
// import {
//     Box, TextField, IconButton, Typography,
//     Tooltip, Menu, MenuItem, ListItemIcon, ListItemText, Avatar,
//     Chip, useTheme, alpha
// } from '@mui/material';
// import {
//     TravelExplore as TravelExploreIcon 
// } from '@mui/icons-material';

// import {
//     Send as SendIcon,
//     MoreVert as MoreVertIcon,
//     FileUpload as FileUploadIcon,
//     Image as ImageIcon,
//     Delete as DeleteIcon,
//     Code as CodeIcon,
//     Download as DownloadIcon,
//     ContentCopy as ContentCopyIcon,
//     Close as CloseIcon,
//     Functions as FunctionsIcon,       // For Quantix (mathematical proof)
//     AccountTree as AccountTreeIcon, // For ADRE (branching reasoning)
// } from '@mui/icons-material';

// // --- Custom Components ---
// import BrainNetworkBackground from './BrainNetworkBackground';

// // --- Sub-components ---
// const TypingIndicator = ({ status }) => {
//     const theme = useTheme(); const containerVariants = { animate: { transition: { staggerChildren: 0.15 } } }; const dotVariants = { initial: { y: "0%" }, animate: { y: "-100%" } }; const dotTransition = { duration: 0.5, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' };
//     return (<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 2 }}><Avatar sx={{ bgcolor: 'secondary.main', width: 36, height: 36, filter: `drop-shadow(0 0 5px ${theme.palette.secondary.main})` }}>{'✨'}</Avatar><Box sx={{ display: 'flex', alignItems: 'center', pt: '8px', gap: 1.5 }}><Typography variant="body2" color="text.secondary">{status}</Typography><motion.div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '24px' }} variants={containerVariants} initial="initial" animate="animate">{[...Array(3)].map((_, index) => (<motion.div key={index} style={{ width: 8, height: 8, background: `linear-gradient(180deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`, borderRadius: '4px', boxShadow: `0 0 8px ${alpha(theme.palette.primary.light, 0.7)}` }} variants={dotVariants} transition={dotTransition} />))}</motion.div></Box></Box>);
// };
// const EditableChatTitle = ({ title, chatId, onRename }) => {
//     const [isEditing, setIsEditing] = useState(false); const [newTitle, setNewTitle] = useState(title); useEffect(() => { setNewTitle(title); }, [title]);
//     const handleRename = async () => { if (!newTitle.trim() || newTitle.trim() === title) { setNewTitle(title); setIsEditing(false); return; } try { const res = await api.patch(`/api/chat/${chatId}`, { title: newTitle.trim() }); onRename(res.data); toast.success('Chat renamed!'); } catch (err) { toast.error('Rename failed.'); } finally { setIsEditing(false); } };
//     return isEditing ? (<TextField value={newTitle} onChange={(e) => setNewTitle(e.target.value)} size="small" variant="standard" autoFocus onBlur={handleRename} onKeyDown={(e) => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') { setIsEditing(false); setNewTitle(title); } }} sx={{ '& .MuiInput-input': { fontWeight: 600, fontSize: '1.25rem' } }} />) : (<Typography variant="h6" noWrap onClick={() => setIsEditing(true)} sx={{ cursor: 'pointer', fontWeight: 600, '&:hover': { color: 'primary.light' } }}>{title}</Typography>);
// };
// const formatQuantixResult = (data) => {
//     if (!data || !data.winningProof) return "### ⚛️ Quantix Engine\n\nReceived an invalid or empty response from the engine."; const { problem, conclusion, winningSolver, winningProof } = data; const { finalAnswer, solutionCode, reasoningSummary } = winningProof; let markdown = `### ⚛️ Quantix Engine Verified Solution\n\n**Problem:**\n> ${problem}\n\n**Conclusion:**\n> ${conclusion}\n\n**Winning Solver:** *${winningSolver}*\n\n---\n\n`; if (finalAnswer) markdown += `### Final Answer\n\`\`\`\n${finalAnswer}\n\`\`\`\n\n`; if (reasoningSummary) markdown += `#### Reasoning Summary:\n${reasoningSummary}\n\n`; if (solutionCode) { const lang = solutionCode.includes('def ') && solutionCode.includes('import ') ? 'python' : 'plaintext'; markdown += `#### Solution Code:\n\`\`\`${lang}\n${solutionCode}\n\`\`\`\n`; } return markdown;
// };
// const MessageBubble = React.memo(({ message, onCopy }) => {
//     const isUser = message.role === 'user'; const [isHovered, setIsHovered] = useState(false); const theme = useTheme(); if (message.isStreaming && !message.content) return null;
//     return (<motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3, ease: 'easeOut' }} style={{ alignSelf: isUser ? 'flex-end' : 'flex-start', display: 'flex', alignItems: 'flex-end', gap: '8px', flexDirection: isUser ? 'row' : 'row-reverse' }} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}><Box sx={{ p: 2, my: 1, maxWidth: { xs: 'calc(100vw - 100px)', sm: '600px', md: '750px' }, bgcolor: isUser ? alpha(theme.palette.primary.main, 0.2) : alpha(theme.palette.background.paper, 0.6), color: 'text.primary', borderRadius: isUser ? '20px 5px 20px 20px' : '5px 20px 20px 20px', border: `1px solid ${alpha(theme.palette.divider, 0.2)}`, backdropFilter: 'blur(5px)', '.inline-code': { backgroundColor: alpha(theme.palette.primary.light, 0.15), color: theme.palette.primary.light, padding: '0.2em 0.4em', margin: '0 0.2em', borderRadius: '4px', fontSize: '0.875em', fontFamily: 'Fira Code, Roboto Mono, monospace', } }}><Box sx={{ wordWrap: 'break-word', '& > *:first-of-type': { mt: 0 }, '& > *:last-of-type': { mb: 0 } }}><ReactMarkdown components={{ code({ node, inline, className, children, ...props }) { const match = /language-(\w+)/.exec(className || ''); return !inline && match ? (<Box sx={{ my: 1.5, position: 'relative' }}><SyntaxHighlighter style={vscDarkPlus} language={match[1]} PreTag="div" children={String(children).replace(/\n$/, '')} {...props} /></Box>) : (<code className="inline-code" {...props}>{children}</code>); }, img({ src, alt }) { return (<Box sx={{ position: 'relative', mt: 1.5, mb: 1 }}><img src={src} alt={alt} style={{ maxWidth: '100%', borderRadius: '8px' }} /><Tooltip title="Download Image"><IconButton onClick={() => saveAs(src, `aura-image-${Date.now()}.png`)} size="small" sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(0,0,0,0.5)', color: 'white', '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' } }}><DownloadIcon fontSize="small" /></IconButton></Tooltip></Box>); } }}>{message.content}</ReactMarkdown></Box>{message.duration && !message.isStreaming && (<Typography variant="caption" sx={{ display: 'block', textAlign: 'right', mt: 1, opacity: 0.6 }}>{message.duration}s</Typography>)}</Box><AnimatePresence>{isHovered && !isUser && !message.isStreaming && message.content && (<motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}><Tooltip title="Copy Response"><IconButton onClick={onCopy} size="small" sx={{ color: 'text.secondary' }}><ContentCopyIcon fontSize="small" /></IconButton></Tooltip></motion.div>)}</AnimatePresence></motion.div>);
// });
// const useChatLogic = () => {
//     const { chatId: urlChatId } = useParams(); const navigate = useNavigate(); const [chatId, setChatId] = useState(urlChatId); useEffect(() => { setChatId(urlChatId); }, [urlChatId]); return { chatId, setChatId, navigate };
// };

// // --- Main Chat Component ---
// const AuroraChat = () => {
//     const [messages, setMessages] = useState([]); const [input, setInput] = useState(''); const [isLoading, setIsLoading] = useState(false); const [chat, setChat] = useState(null); const [menuAnchor, setMenuAnchor] = useState(null); const { user, token } = useAuth(); const { chatId, navigate } = useChatLogic(); const messagesEndRef = useRef(null); const [status, setStatus] = useState('Ready'); const [isResearchMode, setIsResearchMode] = useState(false); const [isQuantixMode, setIsQuantixMode] = useState(false); const [isThirdEyeMode, setIsThirdEyeMode] = useState(false); const theme = useTheme(); const [file, setFile] = useState(null); const [streamingMessage, setStreamingMessage] = useState({ id: null, content: '' });
//     const { selectedModel } = useModel();
//     const fetchChatData = useCallback(async (id) => { if (id) { try { const res = await api.get(`/api/chat/${id}`); setChat(res.data); setMessages(res.data.messages || []); } catch (error) { toast.error('Could not load or refresh the chat.'); navigate('/dashboard'); } } else { setChat(null); setMessages([]); } }, [navigate]);
//     useEffect(() => { if (chatId) { fetchChatData(chatId); } else { setChat(null); setMessages([]); } }, [chatId, fetchChatData]);
//     useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, streamingMessage]);
//     const handleImageGeneration = useCallback(async (prompt) => { if (user.plan !== 'premium') { toast.error('Image generation is a premium feature.'); setIsLoading(false); setMessages(prev => prev.slice(0, -1)); return; } const imagePrompt = prompt.substring(8).trim(); const startTime = Date.now(); try { const res = await api.post('/api/image/generate', { prompt: imagePrompt }); const endTime = Date.now(); const duration = ((endTime - startTime) / 1000).toFixed(2); const newImageMessage = { role: 'assistant', content: `![Generated Image for "${imagePrompt}"](${res.data.url})`, timestamp: new Date(), _id: `img-${Date.now()}`, duration: duration }; setMessages(prev => [...prev, newImageMessage]); } catch (error) { toast.error(error.response?.data?.message || 'Failed to generate image.'); setMessages(prev => prev.slice(0, -1)); } }, [user.plan]);
//     const handleSendMessage = useCallback(async (promptOverride = null) => {
//         const prompt = (promptOverride || input).trim();
//         if ((!prompt && !file) || isLoading) return;
        
//         if (isThirdEyeMode) {
//             setStatus('🚀 Initiating ThirdEye Analysis...');
//             setIsLoading(true);
//             setInput('');
//             try {
//                 const res = await api.post('/api/thirdeye/predict', {
//                     prompt,
//                     domain: 'general_analysis'
//                 });
//                 toast.success('ThirdEye analysis initiated! Redirecting to the report page...');
//                 navigate(`/analysis/${res.data.reportId}`);
//             } catch (error) {
//                 toast.error(error.response?.data?.message || 'Failed to start ThirdEye analysis.');
//                 setIsLoading(false);
//             }
//             return;
//         }
        
//         const userMessageContent = file ? `**File:** ${file.name}\n\n**Query:** ${prompt}` : prompt;
//         const userMessage = { role: 'user', content: userMessageContent, _id: `user-${Date.now()}`, timestamp: new Date() };
//         const currentFile = file;
//         setMessages(prev => [...prev, userMessage]);
//         setInput('');
//         setIsLoading(true);
//         setFile(null);
//         const assistantId = `assistant-${Date.now()}`;
//         const startTime = Date.now();
//         let finalContent = '';
//         if (currentFile) {
//             setStatus('🚀 Analyzing Document...');
//             setStreamingMessage({ id: assistantId, content: '' });
//             const formData = new FormData();
//             formData.append('document', currentFile);
//             formData.append('query', prompt);
//             formData.append('model', selectedModel);
//             if (chatId) formData.append('chatId', chatId);
//             formData.append('mode', 'document_qa');
//             try {
//                 await analyzeDocumentStream(formData, (type, data) => {
//                     if (type === 'phase' || type === 'status') { setStatus(data.message || `Phase: ${data.name} (${data.status})`); } else if (type === 'content') { finalContent += data; setStreamingMessage(prev => ({ ...prev, content: finalContent })); } else if (type === 'persist') { navigate(`/chat/${data.chatId}`, { replace: true }); setChat({ _id: data.chatId, title: data.title }); } else if (type === 'error') { throw new Error(data.message); } }, token);
//                 const duration = ((Date.now() - startTime) / 1000).toFixed(2);
//                 setMessages(prev => [...prev, { role: 'assistant', content: finalContent, _id: assistantId, timestamp: new Date(), duration }]);
//             } catch (error) {
//                 toast.error(`Analysis Error: ${error.message}`);
//                 setMessages(prev => prev.filter(msg => msg._id !== userMessage._id));
//             } finally {
//                 setIsLoading(false);
//                 setStatus('Ready');
//                 setStreamingMessage({ id: null, content: '' });
//             }
//             return;
//         }
//         if (prompt.toLowerCase().startsWith('/imagine ')) {
//             setStatus('🎨 Generating Image...');
//             await handleImageGeneration(prompt);
//             setIsLoading(false);
//             setStatus('Ready');
//             return;
//         }
//         setStreamingMessage({ id: assistantId, content: '' });
//         let endpoint = `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/chat/stream`;
//         let bodyPayload = { prompt, chatId, model: selectedModel };
//         if (isQuantixMode) {
//             setStatus('⚛️ Submitting to Quantix Engine...');
//             endpoint = `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/quantix/solve`;
//             bodyPayload = { problem: prompt, chatId, model: selectedModel };
//         } else if (isResearchMode) {
//             setStatus('🧠 Initiating Deep Reasoning...');
//             endpoint = `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/chat/research`;
//             bodyPayload = { query: prompt, chatId, model: selectedModel };
//         } else {
//             setStatus('💬 Thinking...');
//         }
//         const body = JSON.stringify(bodyPayload);
//         try {
//             const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: body });
//             if (!res.ok) { throw new Error((await res.json()).message || 'An error occurred.'); }
//             if (!res.body) { throw new Error("Response body is empty."); }
//             const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
//             let buffer = '';
//             while (true) {
//                 const { done, value } = await reader.read();
//                 if (done) break;
//                 buffer += value;
//                 let boundary = buffer.indexOf('\n\n');
//                 while (boundary !== -1) {
//                     const chunk = buffer.substring(0, boundary);
//                     buffer = buffer.substring(boundary + 2);
//                     const eventLine = chunk.match(/event: (.*)/);
//                     const dataLine = chunk.match(/data: (.*)/);
//                     if (eventLine && dataLine) {
//                         const eventType = eventLine[1];
//                         const eventData = JSON.parse(dataLine[1]);
//                         if (eventType === 'status' || eventType === 'phase') { setStatus(eventData.message || `Phase: ${eventData.name} (${eventData.status})`); } else if (eventType === 'content') { finalContent += eventData; setStreamingMessage(prev => ({ ...prev, content: prev.content + eventData })); } else if (eventType === 'success') { const newQuantixContent = formatQuantixResult(eventData.result); finalContent = newQuantixContent; setStreamingMessage(prev => ({ ...prev, content: newQuantixContent })); } else if (eventType === 'final_response') { const report = eventData.content; const newReportContent = `### Aura Deep Reasoning Report...\n\n**Winning Hypothesis:** *${report.winning_hypothesis}* (Confidence: ${(report.confidence_score * 100).toFixed(1)}%)\n\n---\n\n**Executive Summary:**\n> ${report.summary}\n\n---\n\n**Detailed Answer:**\n${report.final_answer}\n\n---\n\n**Key Supporting Evidence:**\n${report.supporting_evidence.map(e => `* **[${e.source}]** ${e.summary.replace(/'/g, "")}`).join('\n')}\n\n*Full reasoning trace is available in the chat export.*`; finalContent = newReportContent; setStreamingMessage(prev => ({ ...prev, content: newReportContent })); } else if ((eventType === 'done' || eventType === 'persist') && !chatId && eventData.chatId) { navigate(`/chat/${eventData.chatId}`, { replace: true }); } else if (eventType === 'error') { throw new Error(eventData.message); }
//                     }
//                     boundary = buffer.indexOf('\n\n');
//                 }
//             }
//             const duration = ((Date.now() - startTime) / 1000).toFixed(2);
//             setMessages(prev => [...prev, { role: 'assistant', content: finalContent, _id: assistantId, timestamp: new Date(), duration }]);
//         } catch (error) {
//             toast.error(`Error: ${error.message}`);
//             setMessages(prev => prev.filter(msg => msg._id !== userMessage._id));
//         } finally {
//             setIsLoading(false);
//             setStatus('Ready');
//             if (isResearchMode) setIsResearchMode(false);
//             if (isQuantixMode) setIsQuantixMode(false);
//             setStreamingMessage({ id: null, content: '' });
//         }
//     }, [input, isLoading, token, chatId, navigate, file, isResearchMode, isQuantixMode, isThirdEyeMode, handleImageGeneration, selectedModel]);
//     const onDrop = useCallback(async (acceptedFiles) => { if (user.plan !== 'premium') { toast.error('File upload is a premium feature.'); return; } if (!acceptedFiles || acceptedFiles.length === 0) return; const selectedFile = acceptedFiles[0]; setFile(selectedFile); toast.success(`Selected "${selectedFile.name}". Now, ask a question about it.`); }, [user.plan]);
//     const { getRootProps, getInputProps, open } = useDropzone({ onDrop, noClick: true, noKeyboard: true, accept: { 'application/pdf': ['.pdf'], 'text/plain': ['.txt'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] }, multiple: false });
//     const handleExport = (formatType) => { setMenuAnchor(null); const content = formatType === 'json' ? JSON.stringify(messages, null, 2) : messages.map(m => `[${new Date(m.timestamp).toLocaleString()}] ${m.role.toUpperCase()}: ${m.content}`).join('\n\n'); const blob = new Blob([content], { type: formatType === 'json' ? 'application/json' : 'text/plain' }); saveAs(blob, `Aura-Chat-${chatId}.${formatType}`); toast.success(`Chat exported as ${formatType.toUpperCase()}`); };
//     const handleDelete = async () => { setMenuAnchor(null); if (window.confirm('Are you sure? This action is permanent.')) { try { await api.delete(`/api/chat/${chatId}`); toast.success('Chat deleted.'); navigate('/dashboard', { replace: true }); } catch (error) { toast.error('Failed to delete chat.'); } } };

//     return (
//         <Box sx={{
//             height: 'calc(100vh - 64px - 48px)',
//             display: 'flex', flexDirection: 'column', position: 'relative',
//             overflow: 'hidden'
//         }}>
//             <BrainNetworkBackground />

//             <Box sx={{
//                 position: 'relative', zIndex: 10, flexShrink: 0, px: 2, py: 1,
//                 display: 'flex', alignItems: 'center', justifyContent: 'space-between',
//                 background: alpha(theme.palette.background.default, 0.5),
//                 backdropFilter: 'blur(4px)',
//                 borderBottom: `1px solid ${alpha(theme.palette.divider, 0.2)}`
//             }}>
//                 <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', minWidth: 0 }}>
//                     {chat ? <EditableChatTitle title={chat.title} chatId={chatId} onRename={(updated) => setChat(updated)} /> : <Typography variant="h6" noWrap sx={{fontWeight: 600}}>New Query</Typography>}
//                     <IconButton onClick={(e) => setMenuAnchor(e.currentTarget)} disabled={isLoading || !chatId} size="small" sx={{ ml: 1 }}><MoreVertIcon /></IconButton>
//                 </Box>
                
//                 <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
//                     <ModelSelector />
                    
//                     <Tooltip title={isQuantixMode ? "Proof Mode is ON" : "Toggle Proof Mode"}>
//                         <Chip 
//                             icon={<FunctionsIcon />} 
//                             label="Quantix" 
//                             onClick={() => { setIsQuantixMode(!isQuantixMode); if (!isQuantixMode) setIsResearchMode(false); }} 
//                             color={isQuantixMode ? "secondary" : "default"} 
//                             variant={isQuantixMode ? "filled" : "outlined"} 
//                             disabled={isLoading} 
//                             sx={{ cursor: 'pointer' }} 
//                         />
//                     </Tooltip>
                    
//                     <Tooltip title={isResearchMode ? "Deep Reasoning is ON" : "Toggle Deep Reasoning Mode"}>
//                         <Chip 
//                             icon={<AccountTreeIcon />} 
//                             label="ADRE" 
//                             onClick={() => { setIsResearchMode(!isResearchMode); if (!isResearchMode) setIsQuantixMode(false); }} 
//                             color={isResearchMode ? "primary" : "default"} 
//                             variant={isResearchMode ? "filled" : "outlined"} 
//                             disabled={isLoading} 
//                             sx={{ cursor: 'pointer' }} 
//                         />
//                     </Tooltip>

//                     <Tooltip title={isThirdEyeMode ? "ThirdEye Analysis is ON" : "Toggle ThirdEye Deep Analysis Mode"}>
//                         <Chip
//                             icon={<TravelExploreIcon />}
//                             label="ThirdEye"
//                             onClick={() => {
//                                 setIsThirdEyeMode(!isThirdEyeMode);
//                                 if (!isThirdEyeMode) {
//                                     setIsResearchMode(false);
//                                     setIsQuantixMode(false);
//                                 }
//                             }}
//                             color={isThirdEyeMode ? "success" : "default"}
//                             variant={isThirdEyeMode ? "filled" : "outlined"}
//                             disabled={isLoading}
//                             sx={{ cursor: 'pointer' }}
//                         />
//                     </Tooltip>
//                 </Box>
//             </Box>

//             <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
//                 <MenuItem onClick={() => handleExport('json')}><ListItemIcon><CodeIcon fontSize="small" /></ListItemIcon><ListItemText>Export as JSON</ListItemText></MenuItem>
//                 <MenuItem onClick={() => handleExport('txt')}><ListItemIcon><DownloadIcon fontSize="small" /></ListItemIcon><ListItemText>Export as TXT</ListItemText></MenuItem>
//                 <MenuItem onClick={handleDelete} sx={{ color: 'error.main' }}><ListItemIcon><DeleteIcon fontSize="small" sx={{ color: 'error.main' }} /></ListItemIcon><ListItemText>Delete Chat</ListItemText></MenuItem>
//             </Menu>

//             <Box sx={{ flex: 1, overflowY: 'auto', zIndex: 5, p: { xs: 1, sm: 2, md: 3 } }} {...getRootProps()}>
//                 <input {...getInputProps()} />
//                 <Box sx={{ maxWidth: '800px', width: '100%', mx: 'auto', display: 'flex', flexDirection: 'column' }}>
//                     <AnimatePresence>
//                         {messages.map((msg) => (<MessageBubble key={msg._id} message={msg} onCopy={() => { navigator.clipboard.writeText(msg.content); toast.success('Copied to clipboard!'); }}/>))}
//                     </AnimatePresence>
//                     {streamingMessage.id && (<MessageBubble message={{ role: 'assistant', content: streamingMessage.content, _id: streamingMessage.id, isStreaming: true }} onCopy={() => {}} />)}
//                     {isLoading && !streamingMessage.content && <TypingIndicator status={status} />}
//                     <div ref={messagesEndRef} />
//                 </Box>
//             </Box>

//             <Box sx={{
//                 position: 'relative', zIndex: 10, flexShrink: 0, p: 2, pt: 1,
//                 background: alpha(theme.palette.background.default, 0.5),
//                 backdropFilter: 'blur(4px)',
//                 borderTop: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
//             }}>
//                 <AnimatePresence>
//                 {file && (
//                     <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
//                     <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
//                         <Chip label={file.name} onDelete={() => setFile(null)} color="primary" deleteIcon={<CloseIcon />} />
//                     </Box>
//                     </motion.div>
//                 )}
//                 </AnimatePresence>
//                 <Box sx={{
//                     display: 'flex', alignItems: 'center', gap: 1, maxWidth: '848px', mx: 'auto', p: 1,
//                     borderRadius: '12px', border: `1px solid ${alpha(theme.palette.divider, 0.3)}`,
//                     bgcolor: alpha(theme.palette.background.paper, 0.5),
//                     transition: 'border-color 0.2s, box-shadow 0.2s',
//                     '&:focus-within': { borderColor: theme.palette.primary.main, boxShadow: `0 0 0 2px ${alpha(theme.palette.primary.main, 0.3)}` }
//                 }}>
//                     <Tooltip title={user?.plan !== 'premium' ? "Upgrade to upload files" : "Upload a Document to analyze"}>
//                         <span><IconButton onClick={open} disabled={isLoading || user?.plan !== 'premium'}><FileUploadIcon /></IconButton></span>
//                     </Tooltip>
//                     <Tooltip title={user?.plan !== 'premium' ? "Upgrade for Image Generation" : "Generate an Image: /imagine ..."}>
//                         <IconButton disabled={isLoading || user?.plan !== 'premium'} onClick={() => setInput('/imagine ')}><ImageIcon /></IconButton>
//                     </Tooltip>
//                     <TextField fullWidth multiline maxRows={5} variant="standard" size="small"
//                         placeholder={isLoading ? "Processing..." : file ? `Ask a question about ${file.name}...` : (isThirdEyeMode ? "Enter a topic for deep analysis..." : (isQuantixMode ? "Enter a problem for a verified proof..." : (isResearchMode ? "Enter reasoning topic..." : "Ask a follow-up, or start a new query...")))}
//                         value={input} onChange={(e) => setInput(e.target.value)}
//                         onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())} 
//                         disabled={isLoading} autoFocus 
//                         InputProps={{ disableUnderline: true, sx: { fontSize: '1rem' } }} 
//                     />
//                      <AnimatePresence>
//                         {(!isLoading && (input.trim() || file)) && (
//                             <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
//                                 <IconButton color="primary" onClick={() => handleSendMessage()}>
//                                     <SendIcon />
//                                 </IconButton>
//                             </motion.div>
//                         )}
//                     </AnimatePresence>
//                 </Box>
//             </Box>
//         </Box>
//     );
// };

// export default AuroraChat;
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useDropzone } from 'react-dropzone';
import { saveAs } from 'file-saver';
import api, { analyzeDocumentStream } from '../config/axios';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { motion, AnimatePresence } from 'framer-motion';

import { useModel } from '../context/ModelContext';
import ModelSelector from '../components/ModelSelector';

// --- Material-UI Components ---
import {
    Box, TextField, IconButton, Typography,
    Tooltip, Menu, MenuItem, ListItemIcon, ListItemText, Avatar,
    Chip, useTheme, alpha
} from '@mui/material';
import {
    TravelExplore as TravelExploreIcon 
} from '@mui/icons-material';

import {
    Send as SendIcon,
    MoreVert as MoreVertIcon,
    FileUpload as FileUploadIcon,
    Image as ImageIcon,
    Delete as DeleteIcon,
    Code as CodeIcon,
    Download as DownloadIcon,
    ContentCopy as ContentCopyIcon,
    Close as CloseIcon,
    Functions as FunctionsIcon,       // For Quantix (mathematical proof)
    AccountTree as AccountTreeIcon, // For ADRE (branching reasoning)
} from '@mui/icons-material';

// --- Custom Components ---
import BrainNetworkBackground from './BrainNetworkBackground';

// --- Sub-components ---
const TypingIndicator = ({ status }) => {
    const theme = useTheme(); const containerVariants = { animate: { transition: { staggerChildren: 0.15 } } }; const dotVariants = { initial: { y: "0%" }, animate: { y: "-100%" } }; const dotTransition = { duration: 0.5, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' };
    return (<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 2 }}><Avatar sx={{ bgcolor: 'secondary.main', width: 36, height: 36, filter: `drop-shadow(0 0 5px ${theme.palette.secondary.main})` }}>{'✨'}</Avatar><Box sx={{ display: 'flex', alignItems: 'center', pt: '8px', gap: 1.5 }}><Typography variant="body2" color="text.secondary">{status}</Typography><motion.div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '24px' }} variants={containerVariants} initial="initial" animate="animate">{[...Array(3)].map((_, index) => (<motion.div key={index} style={{ width: 8, height: 8, background: `linear-gradient(180deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`, borderRadius: '4px', boxShadow: `0 0 8px ${alpha(theme.palette.primary.light, 0.7)}` }} variants={dotVariants} transition={dotTransition} />))}</motion.div></Box></Box>);
};
const EditableChatTitle = ({ title, chatId, onRename }) => {
    const [isEditing, setIsEditing] = useState(false); const [newTitle, setNewTitle] = useState(title); useEffect(() => { setNewTitle(title); }, [title]);
    const handleRename = async () => { if (!newTitle.trim() || newTitle.trim() === title) { setNewTitle(title); setIsEditing(false); return; } try { const res = await api.patch(`/api/chat/${chatId}`, { title: newTitle.trim() }); onRename(res.data); toast.success('Chat renamed!'); } catch (err) { toast.error('Rename failed.'); } finally { setIsEditing(false); } };
    return isEditing ? (<TextField value={newTitle} onChange={(e) => setNewTitle(e.target.value)} size="small" variant="standard" autoFocus onBlur={handleRename} onKeyDown={(e) => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') { setIsEditing(false); setNewTitle(title); } }} sx={{ '& .MuiInput-input': { fontWeight: 600, fontSize: '1.25rem' } }} />) : (<Typography variant="h6" noWrap onClick={() => setIsEditing(true)} sx={{ cursor: 'pointer', fontWeight: 600, '&:hover': { color: 'primary.light' } }}>{title}</Typography>);
};
const formatQuantixResult = (data) => {
    if (!data || !data.winningProof) return "### ⚛️ Quantix Engine\n\nReceived an invalid or empty response from the engine."; const { problem, conclusion, winningSolver, winningProof } = data; const { finalAnswer, solutionCode, reasoningSummary } = winningProof; let markdown = `### ⚛️ Quantix Engine Verified Solution\n\n**Problem:**\n> ${problem}\n\n**Conclusion:**\n> ${conclusion}\n\n**Winning Solver:** *${winningSolver}*\n\n---\n\n`; if (finalAnswer) markdown += `### Final Answer\n\`\`\`\n${finalAnswer}\n\`\`\`\n\n`; if (reasoningSummary) markdown += `#### Reasoning Summary:\n${reasoningSummary}\n\n`; if (solutionCode) { const lang = solutionCode.includes('def ') && solutionCode.includes('import ') ? 'python' : 'plaintext'; markdown += `#### Solution Code:\n\`\`\`${lang}\n${solutionCode}\n\`\`\`\n`; } return markdown;
};
const MessageBubble = React.memo(({ message, onCopy }) => {
    const isUser = message.role === 'user'; const [isHovered, setIsHovered] = useState(false); const theme = useTheme(); if (message.isStreaming && !message.content) return null;
    return (<motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3, ease: 'easeOut' }} style={{ alignSelf: isUser ? 'flex-end' : 'flex-start', display: 'flex', alignItems: 'flex-end', gap: '8px', flexDirection: isUser ? 'row' : 'row-reverse' }} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}><Box sx={{ p: 2, my: 1, maxWidth: { xs: 'calc(100vw - 100px)', sm: '600px', md: '750px' }, bgcolor: isUser ? alpha(theme.palette.primary.main, 0.2) : alpha(theme.palette.background.paper, 0.6), color: 'text.primary', borderRadius: isUser ? '20px 5px 20px 20px' : '5px 20px 20px 20px', border: `1px solid ${alpha(theme.palette.divider, 0.2)}`, backdropFilter: 'blur(5px)', '.inline-code': { backgroundColor: alpha(theme.palette.primary.light, 0.15), color: theme.palette.primary.light, padding: '0.2em 0.4em', margin: '0 0.2em', borderRadius: '4px', fontSize: '0.875em', fontFamily: 'Fira Code, Roboto Mono, monospace', } }}><Box sx={{ wordWrap: 'break-word', '& > *:first-of-type': { mt: 0 }, '& > *:last-of-type': { mb: 0 } }}><ReactMarkdown components={{ code({ node, inline, className, children, ...props }) { const match = /language-(\w+)/.exec(className || ''); return !inline && match ? (<Box sx={{ my: 1.5, position: 'relative' }}><SyntaxHighlighter style={vscDarkPlus} language={match[1]} PreTag="div" children={String(children).replace(/\n$/, '')} {...props} /></Box>) : (<code className="inline-code" {...props}>{children}</code>); }, img({ src, alt }) { return (<Box sx={{ position: 'relative', mt: 1.5, mb: 1 }}><img src={src} alt={alt} style={{ maxWidth: '100%', borderRadius: '8px' }} /><Tooltip title="Download Image"><IconButton onClick={() => saveAs(src, `aura-image-${Date.now()}.png`)} size="small" sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(0,0,0,0.5)', color: 'white', '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' } }}><DownloadIcon fontSize="small" /></IconButton></Tooltip></Box>); } }}>{message.content}</ReactMarkdown></Box>{message.duration && !message.isStreaming && (<Typography variant="caption" sx={{ display: 'block', textAlign: 'right', mt: 1, opacity: 0.6 }}>{message.duration}s</Typography>)}</Box><AnimatePresence>{isHovered && !isUser && !message.isStreaming && message.content && (<motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}><Tooltip title="Copy Response"><IconButton onClick={onCopy} size="small" sx={{ color: 'text.secondary' }}><ContentCopyIcon fontSize="small" /></IconButton></Tooltip></motion.div>)}</AnimatePresence></motion.div>);
});
const useChatLogic = () => {
    const { chatId: urlChatId } = useParams(); const navigate = useNavigate(); const [chatId, setChatId] = useState(urlChatId); useEffect(() => { setChatId(urlChatId); }, [urlChatId]); return { chatId, setChatId, navigate };
};

// --- Main Chat Component ---
const AuroraChat = () => {
    const [messages, setMessages] = useState([]); const [input, setInput] = useState(''); const [isLoading, setIsLoading] = useState(false); const [chat, setChat] = useState(null); const [menuAnchor, setMenuAnchor] = useState(null); const { user, token } = useAuth(); const { chatId, navigate } = useChatLogic(); const messagesEndRef = useRef(null); const [status, setStatus] = useState('Ready'); const [isResearchMode, setIsResearchMode] = useState(false); const [isQuantixMode, setIsQuantixMode] = useState(false); const [isThirdEyeMode, setIsThirdEyeMode] = useState(false); const theme = useTheme(); const [file, setFile] = useState(null); const [streamingMessage, setStreamingMessage] = useState({ id: null, content: '' });
    const { selectedModel } = useModel();
    const fetchChatData = useCallback(async (id) => { if (id) { try { const res = await api.get(`/api/chat/${id}`); setChat(res.data); setMessages(res.data.messages || []); } catch (error) { toast.error('Could not load or refresh the chat.'); navigate('/dashboard'); } } else { setChat(null); setMessages([]); } }, [navigate]);
    useEffect(() => { if (chatId) { fetchChatData(chatId); } else { setChat(null); setMessages([]); } }, [chatId, fetchChatData]);
    useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, streamingMessage]);
    const handleImageGeneration = useCallback(async (prompt) => { if (user.plan !== 'premium') { toast.error('Image generation is a premium feature.'); setIsLoading(false); setMessages(prev => prev.slice(0, -1)); return; } const imagePrompt = prompt.substring(8).trim(); const startTime = Date.now(); try { const res = await api.post('/api/image/generate', { prompt: imagePrompt }); const endTime = Date.now(); const duration = ((endTime - startTime) / 1000).toFixed(2); const newImageMessage = { role: 'assistant', content: `![Generated Image for "${imagePrompt}"](${res.data.url})`, timestamp: new Date(), _id: `img-${Date.now()}`, duration: duration }; setMessages(prev => [...prev, newImageMessage]); } catch (error) { toast.error(error.response?.data?.message || 'Failed to generate image.'); setMessages(prev => prev.slice(0, -1)); } }, [user.plan]);
    const handleSendMessage = useCallback(async (promptOverride = null) => {
        const prompt = (promptOverride || input).trim();
        if ((!prompt && !file) || isLoading) return;
        
        if (isThirdEyeMode) {
            setStatus('🚀 Initiating ThirdEye Analysis...');
            setIsLoading(true);
            setInput('');
            try {
                const res = await api.post('/api/thirdeye/predict', {
                    prompt,
                    domain: 'general_analysis'
                });
                toast.success('ThirdEye analysis initiated! Redirecting to the report page...');
                navigate(`/analysis/${res.data.reportId}`);
            } catch (error) {
                toast.error(error.response?.data?.message || 'Failed to start ThirdEye analysis.');
                setIsLoading(false);
            }
            return;
        }
        
        const userMessageContent = file ? `**File:** ${file.name}\n\n**Query:** ${prompt}` : prompt;
        const userMessage = { role: 'user', content: userMessageContent, _id: `user-${Date.now()}`, timestamp: new Date() };
        const currentFile = file;
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
        setFile(null);
        const assistantId = `assistant-${Date.now()}`;
        const startTime = Date.now();
        let finalContent = '';
        if (currentFile) {
            setStatus('🚀 Analyzing Document...');
            setStreamingMessage({ id: assistantId, content: '' });
            const formData = new FormData();
            formData.append('document', currentFile);
            formData.append('query', prompt);
            formData.append('model', selectedModel);
            if (chatId) formData.append('chatId', chatId);
            formData.append('mode', 'document_qa');
            try {
                await analyzeDocumentStream(formData, (type, data) => {
                    if (type === 'phase' || type === 'status') { setStatus(data.message || `Phase: ${data.name} (${data.status})`); } else if (type === 'content') { finalContent += data; setStreamingMessage(prev => ({ ...prev, content: finalContent })); } else if (type === 'persist') { navigate(`/chat/${data.chatId}`, { replace: true }); setChat({ _id: data.chatId, title: data.title }); } else if (type === 'error') { throw new Error(data.message); } }, token);
                const duration = ((Date.now() - startTime) / 1000).toFixed(2);
                setMessages(prev => [...prev, { role: 'assistant', content: finalContent, _id: assistantId, timestamp: new Date(), duration }]);
            } catch (error) {
                toast.error(`Analysis Error: ${error.message}`);
                setMessages(prev => prev.filter(msg => msg._id !== userMessage._id));
            } finally {
                setIsLoading(false);
                setStatus('Ready');
                setStreamingMessage({ id: null, content: '' });
            }
            return;
        }
        if (prompt.toLowerCase().startsWith('/imagine ')) {
            setStatus('🎨 Generating Image...');
            await handleImageGeneration(prompt);
            setIsLoading(false);
            setStatus('Ready');
            return;
        }
        setStreamingMessage({ id: assistantId, content: '' });
        let endpoint = `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/chat/stream`;
        let bodyPayload = { prompt, chatId, model: selectedModel };
        if (isQuantixMode) {
            setStatus('⚛️ Submitting to Quantix Engine...');
            endpoint = `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/quantix/solve`;
            bodyPayload = { problem: prompt, chatId, model: selectedModel };
        } else if (isResearchMode) {
            setStatus('🧠 Initiating Deep Reasoning...');
            endpoint = `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/chat/research`;
            bodyPayload = { query: prompt, chatId, model: selectedModel };
        } else {
            setStatus('💬 Thinking...');
        }
        const body = JSON.stringify(bodyPayload);
        try {
            const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: body });
            if (!res.ok) { throw new Error((await res.json()).message || 'An error occurred.'); }
            if (!res.body) { throw new Error("Response body is empty."); }
            const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
            let buffer = '';
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += value;
                let boundary = buffer.indexOf('\n\n');
                while (boundary !== -1) {
                    const chunk = buffer.substring(0, boundary);
                    buffer = buffer.substring(boundary + 2);
                    const eventLine = chunk.match(/event: (.*)/);
                    const dataLine = chunk.match(/data: (.*)/);
                    if (eventLine && dataLine) {
                        const eventType = eventLine[1];
                        const eventData = JSON.parse(dataLine[1]);
                        if (eventType === 'status' || eventType === 'phase') { setStatus(eventData.message || `Phase: ${eventData.name} (${eventData.status})`); } else if (eventType === 'content') { finalContent += eventData; setStreamingMessage(prev => ({ ...prev, content: prev.content + eventData })); } else if (eventType === 'success') { const newQuantixContent = formatQuantixResult(eventData.result); finalContent = newQuantixContent; setStreamingMessage(prev => ({ ...prev, content: newQuantixContent })); } else if (eventType === 'final_response') { 
                            let newReportContent = "";
                            
                            // Safely check if the backend already formatted it as a string
                            if (typeof eventData.content === 'string') {
                                newReportContent = eventData.content + '\n\n*Full reasoning trace is available in the chat export.*';
                            } 
                            // Fallback just in case the backend sends the raw JSON object
                            else {
                                const report = eventData.reportData || eventData.content;
                                const evidenceArray = report.supportingEvidence || report.supporting_evidence || [];
                                
                                newReportContent = `### Aura Deep Reasoning Report\n\n**Winning Hypothesis:** *${report.winningHypothesis || report.winning_hypothesis || 'Conclusion'}* (Confidence: ${((report.confidenceScore || report.confidence_score || 0) * 100).toFixed(1)}%)\n\n---\n\n**Executive Summary:**\n> ${report.summary || 'No summary provided.'}\n\n---\n\n**Detailed Answer:**\n${report.finalAnswer || report.final_answer || 'No detailed answer provided.'}\n\n---\n\n**Key Supporting Evidence:**\n${evidenceArray.map(e => `* **[${e.source || 'System'}]** ${(e.summary || '').replace(/'/g, "")}`).join('\n')}\n\n*Full reasoning trace is available in the chat export.*`;
                            }
                            
                            finalContent = newReportContent; 
                            setStreamingMessage(prev => ({ ...prev, content: newReportContent })); 
                        } else if ((eventType === 'done' || eventType === 'persist') && !chatId && eventData.chatId) { navigate(`/chat/${eventData.chatId}`, { replace: true }); } else if (eventType === 'error') { throw new Error(eventData.message); }
                    }
                    boundary = buffer.indexOf('\n\n');
                }
            }
            const duration = ((Date.now() - startTime) / 1000).toFixed(2);
            setMessages(prev => [...prev, { role: 'assistant', content: finalContent, _id: assistantId, timestamp: new Date(), duration }]);
        } catch (error) {
            toast.error(`Error: ${error.message}`);
            setMessages(prev => prev.filter(msg => msg._id !== userMessage._id));
        } finally {
            setIsLoading(false);
            setStatus('Ready');
            if (isResearchMode) setIsResearchMode(false);
            if (isQuantixMode) setIsQuantixMode(false);
            setStreamingMessage({ id: null, content: '' });
        }
    }, [input, isLoading, token, chatId, navigate, file, isResearchMode, isQuantixMode, isThirdEyeMode, handleImageGeneration, selectedModel]);
    const onDrop = useCallback(async (acceptedFiles) => { if (user.plan !== 'premium') { toast.error('File upload is a premium feature.'); return; } if (!acceptedFiles || acceptedFiles.length === 0) return; const selectedFile = acceptedFiles[0]; setFile(selectedFile); toast.success(`Selected "${selectedFile.name}". Now, ask a question about it.`); }, [user.plan]);
    const { getRootProps, getInputProps, open } = useDropzone({ onDrop, noClick: true, noKeyboard: true, accept: { 'application/pdf': ['.pdf'], 'text/plain': ['.txt'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] }, multiple: false });
    const handleExport = (formatType) => { setMenuAnchor(null); const content = formatType === 'json' ? JSON.stringify(messages, null, 2) : messages.map(m => `[${new Date(m.timestamp).toLocaleString()}] ${m.role.toUpperCase()}: ${m.content}`).join('\n\n'); const blob = new Blob([content], { type: formatType === 'json' ? 'application/json' : 'text/plain' }); saveAs(blob, `Aura-Chat-${chatId}.${formatType}`); toast.success(`Chat exported as ${formatType.toUpperCase()}`); };
    const handleDelete = async () => { setMenuAnchor(null); if (window.confirm('Are you sure? This action is permanent.')) { try { await api.delete(`/api/chat/${chatId}`); toast.success('Chat deleted.'); navigate('/dashboard', { replace: true }); } catch (error) { toast.error('Failed to delete chat.'); } } };

    return (
        <Box sx={{
            height: 'calc(100vh - 64px - 48px)',
            display: 'flex', flexDirection: 'column', position: 'relative',
            overflow: 'hidden'
        }}>
            <BrainNetworkBackground />

            <Box sx={{
                position: 'relative', zIndex: 10, flexShrink: 0, px: 2, py: 1,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: alpha(theme.palette.background.default, 0.5),
                backdropFilter: 'blur(4px)',
                borderBottom: `1px solid ${alpha(theme.palette.divider, 0.2)}`
            }}>
                <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', minWidth: 0 }}>
                    {chat ? <EditableChatTitle title={chat.title} chatId={chatId} onRename={(updated) => setChat(updated)} /> : <Typography variant="h6" noWrap sx={{fontWeight: 600}}>New Query</Typography>}
                    <IconButton onClick={(e) => setMenuAnchor(e.currentTarget)} disabled={isLoading || !chatId} size="small" sx={{ ml: 1 }}><MoreVertIcon /></IconButton>
                </Box>
                
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <ModelSelector />
                    
                    <Tooltip title={isQuantixMode ? "Proof Mode is ON" : "Toggle Proof Mode"}>
                        <Chip 
                            icon={<FunctionsIcon />} 
                            label="Quantix" 
                            onClick={() => { setIsQuantixMode(!isQuantixMode); if (!isQuantixMode) setIsResearchMode(false); }} 
                            color={isQuantixMode ? "secondary" : "default"} 
                            variant={isQuantixMode ? "filled" : "outlined"} 
                            disabled={isLoading} 
                            sx={{ cursor: 'pointer' }} 
                        />
                    </Tooltip>
                    
                    <Tooltip title={isResearchMode ? "Deep Reasoning is ON" : "Toggle Deep Reasoning Mode"}>
                        <Chip 
                            icon={<AccountTreeIcon />} 
                            label="ADRE" 
                            onClick={() => { setIsResearchMode(!isResearchMode); if (!isResearchMode) setIsQuantixMode(false); }} 
                            color={isResearchMode ? "primary" : "default"} 
                            variant={isResearchMode ? "filled" : "outlined"} 
                            disabled={isLoading} 
                            sx={{ cursor: 'pointer' }} 
                        />
                    </Tooltip>

                    <Tooltip title={isThirdEyeMode ? "ThirdEye Analysis is ON" : "Toggle ThirdEye Deep Analysis Mode"}>
                        <Chip
                            icon={<TravelExploreIcon />}
                            label="ThirdEye"
                            onClick={() => {
                                setIsThirdEyeMode(!isThirdEyeMode);
                                if (!isThirdEyeMode) {
                                    setIsResearchMode(false);
                                    setIsQuantixMode(false);
                                }
                            }}
                            color={isThirdEyeMode ? "success" : "default"}
                            variant={isThirdEyeMode ? "filled" : "outlined"}
                            disabled={isLoading}
                            sx={{ cursor: 'pointer' }}
                        />
                    </Tooltip>
                </Box>
            </Box>

            <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
                <MenuItem onClick={() => handleExport('json')}><ListItemIcon><CodeIcon fontSize="small" /></ListItemIcon><ListItemText>Export as JSON</ListItemText></MenuItem>
                <MenuItem onClick={() => handleExport('txt')}><ListItemIcon><DownloadIcon fontSize="small" /></ListItemIcon><ListItemText>Export as TXT</ListItemText></MenuItem>
                <MenuItem onClick={handleDelete} sx={{ color: 'error.main' }}><ListItemIcon><DeleteIcon fontSize="small" sx={{ color: 'error.main' }} /></ListItemIcon><ListItemText>Delete Chat</ListItemText></MenuItem>
            </Menu>

            <Box sx={{ flex: 1, overflowY: 'auto', zIndex: 5, p: { xs: 1, sm: 2, md: 3 } }} {...getRootProps()}>
                <input {...getInputProps()} />
                <Box sx={{ maxWidth: '800px', width: '100%', mx: 'auto', display: 'flex', flexDirection: 'column' }}>
                    <AnimatePresence>
                        {messages.map((msg) => (<MessageBubble key={msg._id} message={msg} onCopy={() => { navigator.clipboard.writeText(msg.content); toast.success('Copied to clipboard!'); }}/>))}
                    </AnimatePresence>
                    {streamingMessage.id && (<MessageBubble message={{ role: 'assistant', content: streamingMessage.content, _id: streamingMessage.id, isStreaming: true }} onCopy={() => {}} />)}
                    {isLoading && !streamingMessage.content && <TypingIndicator status={status} />}
                    <div ref={messagesEndRef} />
                </Box>
            </Box>

            <Box sx={{
                position: 'relative', zIndex: 10, flexShrink: 0, p: 2, pt: 1,
                background: alpha(theme.palette.background.default, 0.5),
                backdropFilter: 'blur(4px)',
                borderTop: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
            }}>
                <AnimatePresence>
                {file && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
                        <Chip label={file.name} onDelete={() => setFile(null)} color="primary" deleteIcon={<CloseIcon />} />
                    </Box>
                    </motion.div>
                )}
                </AnimatePresence>
                <Box sx={{
                    display: 'flex', alignItems: 'center', gap: 1, maxWidth: '848px', mx: 'auto', p: 1,
                    borderRadius: '12px', border: `1px solid ${alpha(theme.palette.divider, 0.3)}`,
                    bgcolor: alpha(theme.palette.background.paper, 0.5),
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                    '&:focus-within': { borderColor: theme.palette.primary.main, boxShadow: `0 0 0 2px ${alpha(theme.palette.primary.main, 0.3)}` }
                }}>
                    <Tooltip title={user?.plan !== 'premium' ? "Upgrade to upload files" : "Upload a Document to analyze"}>
                        <span><IconButton onClick={open} disabled={isLoading || user?.plan !== 'premium'}><FileUploadIcon /></IconButton></span>
                    </Tooltip>
                    <Tooltip title={user?.plan !== 'premium' ? "Upgrade for Image Generation" : "Generate an Image: /imagine ..."}>
                        <IconButton disabled={isLoading || user?.plan !== 'premium'} onClick={() => setInput('/imagine ')}><ImageIcon /></IconButton>
                    </Tooltip>
                    <TextField fullWidth multiline maxRows={5} variant="standard" size="small"
                        placeholder={isLoading ? "Processing..." : file ? `Ask a question about ${file.name}...` : (isThirdEyeMode ? "Enter a topic for deep analysis..." : (isQuantixMode ? "Enter a problem for a verified proof..." : (isResearchMode ? "Enter reasoning topic..." : "Ask a follow-up, or start a new query...")))}
                        value={input} onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())} 
                        disabled={isLoading} autoFocus 
                        InputProps={{ disableUnderline: true, sx: { fontSize: '1rem' } }} 
                    />
                     <AnimatePresence>
                        {(!isLoading && (input.trim() || file)) && (
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                                <IconButton color="primary" onClick={() => handleSendMessage()}>
                                    <SendIcon />
                                </IconButton>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </Box>
            </Box>
        </Box>
    );
};

export default AuroraChat;