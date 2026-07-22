
import React, { useState, useEffect } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import api from '../config/axios';
import { motion, AnimatePresence } from 'framer-motion';
import BrainNetworkBackground from './BrainNetworkBackground'; // Adjust path if needed

// MUI Components
import {
    Box, Typography, List, ListItem, ListItemText, CircularProgress, Alert,
    Paper, IconButton, Chip, useTheme, alpha, Link, Dialog, DialogTitle,
    DialogContent, DialogContentText, DialogActions, Button, Snackbar, Stack
} from '@mui/material';

// MUI Icons
import DeleteIcon from '@mui/icons-material/Delete';
import HistoryIcon from '@mui/icons-material/History';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';


const AnalysisHistory = () => {
    // All state and handler functions remain exactly the same
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const theme = useTheme();
    const navigate = useNavigate();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [reportToDelete, setReportToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await api.get('/api/thirdeye/history');
                setHistory(res.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
            } catch (err) {
                setError('Failed to load analysis history. Please try again later.');
            } finally {
                setLoading(false);
            }
        };
        fetchHistory();
    }, []);

    const handleDeleteClick = (report) => {
        setReportToDelete(report);
        setDialogOpen(true);
    };

    const handleDialogClose = () => {
        if (isDeleting) return;
        setDialogOpen(false);
        setReportToDelete(null);
    };

    const handleConfirmDelete = async () => {
        if (!reportToDelete) return;
        setIsDeleting(true);
        try {
            await api.delete(`/api/thirdeye/report/${reportToDelete._id}`);
            setHistory(prevHistory => prevHistory.filter(item => item._id !== reportToDelete._id));
            setSnackbar({ open: true, message: 'Report deleted successfully!', severity: 'success' });
        } catch (err) {
            setSnackbar({ open: true, message: 'Failed to delete report.', severity: 'error' });
        } finally {
            setIsDeleting(false);
            handleDialogClose();
        }
    };

    const getStatusChip = (status) => {
        const statusMap = {
            completed: { label: 'Completed', color: 'success', icon: <CheckCircleOutlineIcon /> },
            failed: { label: 'Failed', color: 'error', icon: <ErrorOutlineIcon /> },
            processing: { label: 'Processing', color: 'info', icon: <AutorenewIcon /> },
            queued: { label: 'Queued', color: 'warning', icon: <HourglassTopIcon /> },
        };
        const { label, color, icon } = statusMap[status] || { label: status, color: 'default', icon: null };
        return <Chip icon={icon} label={label} color={color} size="small" sx={{ mr: 2, fontWeight: 500 }} />;
    };

    const renderEmptyState = () => (
        <Box textAlign="center" sx={{ p: { xs: 4, sm: 8 }, color: 'text.secondary', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <SearchOffIcon sx={{ fontSize: 80, color: theme.palette.primary.dark }}/>
            <Typography variant="h5" component="div" sx={{ fontWeight: 'bold' }}>No History Found</Typography>
            <Typography>Your past analyses will appear here once you run one.</Typography>
            <Button
                variant="outlined"
                color="primary"
                startIcon={<AddCircleOutlineIcon />}
                onClick={() => navigate('/')}
                sx={{ mt: 2, textTransform: 'none', fontWeight: 'bold' }}
            >
                Start New Analysis
            </Button>
        </Box>
    );
    
    const renderContent = () => {
        if (loading) return <CircularProgress size={60} color="primary" />;
        if (error) return <Alert severity="error" variant="filled" sx={{ maxWidth: '500px' }}>{error}</Alert>;

        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
            >
                <Paper
                    elevation={16}
                    sx={{
                        maxWidth: '900px',
                        width: '90vw',
                        maxHeight: '85vh',
                        display: 'flex',
                        flexDirection: 'column',
                        borderRadius: 4,
                        overflow: 'hidden',

                        // --- ✨ KEY CHANGES FOR BLUR TRANSPARENT EFFECT ---
                        backgroundColor: alpha(theme.palette.background.default, 0.4), // Lower opacity for more transparency
                        backdropFilter: 'blur(24px)', // Increased blur
                        border: '1px solid',
                        borderColor: alpha(theme.palette.common.white, 0.2), // Slightly more prominent border
                        boxShadow: `0 4px 30px ${alpha(theme.palette.common.black, 0.5)}`, // Softer, more modern shadow
                    }}
                >
                    {/* The rest of the Paper content remains the same... */}
                    <Box sx={{
                        p: { xs: 2, sm: 3 },
                        display: 'flex',
                        alignItems: 'center',
                        borderBottom: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
                        background: `linear-gradient(145deg, ${alpha(theme.palette.primary.dark, 0.1)}, transparent)`
                    }}>
                        <HistoryIcon sx={{ mr: 2, color: theme.palette.primary.main, fontSize: '2.5rem' }} />
                        <Typography variant="h4" component="h1" sx={{
                            fontWeight: 700,
                            background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`,
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                        }}>
                            Analysis History
                        </Typography>
                    </Box>

                    <Box sx={{ flexGrow: 1, overflowY: 'auto', '&::-webkit-scrollbar': { width: '8px' }, '&::-webkit-scrollbar-track': { background: 'transparent' }, '&::-webkit-scrollbar-thumb': { backgroundColor: alpha(theme.palette.common.white, 0.25), borderRadius: '4px' } }}>
                         {history.length > 0 ? (
                            <List disablePadding>
                                <AnimatePresence>
                                {history.map((report, index) => (
                                    <motion.div
                                        key={report._id}
                                        layout
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, x: -50, transition: { duration: 0.3 } }}
                                        transition={{ delay: index * 0.05 }}
                                    >
                                        <ListItem
                                            divider={index < history.length - 1}
                                            sx={{ p: 0, '&:hover': { bgcolor: alpha(theme.palette.action.hover, 0.2) }, transition: 'background-color 0.2s ease-in-out' }}
                                        >
                                            <Link component={RouterLink} to={`/analysis/${report._id}`} sx={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', width: '100%', p: { xs: 2, sm: 2.5 } }}>
                                                <ListItemText
                                                    primary={report.prompt || 'Untitled Analysis'}
                                                    primaryTypographyProps={{ sx: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 600, fontSize: '1.1rem', mb: 1, color: theme.palette.text.primary } }}
                                                    secondary={
                                                        <Stack direction="row" alignItems="center" spacing={1}>
                                                            {getStatusChip(report.status)}
                                                            <Typography component="span" variant="body2" color="text.secondary">
                                                                {new Date(report.createdAt).toLocaleString()}
                                                            </Typography>
                                                        </Stack>
                                                    }
                                                />
                                                <IconButton
                                                    edge="end"
                                                    aria-label="delete"
                                                    onClick={(e) => { e.preventDefault(); handleDeleteClick(report); }}
                                                    disabled={isDeleting}
                                                    sx={{ color: alpha(theme.palette.error.main, 0.6), '&:hover': { color: theme.palette.error.main, bgcolor: alpha(theme.palette.error.main, 0.1) }, ml: 2 }}
                                                >
                                                    <DeleteIcon />
                                                </IconButton>
                                            </Link>
                                        </ListItem>
                                    </motion.div>
                                ))}
                                </AnimatePresence>
                            </List>
                        ) : (
                           renderEmptyState()
                        )}
                    </Box>
                </Paper>
            </motion.div>
        );
    };

    // The main return with Box wrapper and Dialogs remains unchanged
    return (
        <Box sx={{
            position: 'relative',
            width: '100%',
            minHeight: '100vh',
            overflow: 'hidden',
            color: theme.palette.text.primary,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
        }}>
            <BrainNetworkBackground />
            {renderContent()}

            <Dialog open={dialogOpen} onClose={handleDialogClose} PaperProps={{ sx: { borderRadius: 3 } }}>
                <DialogTitle sx={{ fontWeight: 'bold' }}>Confirm Deletion</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Are you sure you want to permanently delete this report? This action cannot be undone.
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={handleDialogClose} disabled={isDeleting}>Cancel</Button>
                    <Button
                        onClick={handleConfirmDelete}
                        color="error"
                        variant="contained"
                        disabled={isDeleting}
                        startIcon={isDeleting ? <CircularProgress size={20} color="inherit" /> : <DeleteIcon />}
                    >
                        {isDeleting ? 'Deleting...' : 'Delete'}
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar
                open={snackbar.open}
                autoHideDuration={5000}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: '100%', borderRadius: 2, boxShadow: 6 }}>
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </Box>
    );
};

export default AnalysisHistory;