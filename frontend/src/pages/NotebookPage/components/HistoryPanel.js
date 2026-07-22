import React from 'react';
import { Box, List, ListItem, ListItemButton, ListItemText, Typography, Button, IconButton, CircularProgress, Divider, Tooltip } from '@mui/material';
import { Add, Delete, ArrowBack, ChevronLeft } from '@mui/icons-material';
import { motion } from 'framer-motion';

const HistoryPanel = ({ notebooks, isLoading, currentNotebookId, onLoadNotebook, onNewNotebook, onDeleteNotebook, onBack, onClose }) => {
    return (
        <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            style={{ height: '100vh' }}
        >
            <Box sx={{
                width: 280, flexShrink: 0, bgcolor: 'background.paper',
                borderRight: 1, borderColor: 'divider', display: 'flex', flexDirection: 'column', height: '100%'
            }}>
                <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Tooltip title="Back to Dashboard">
                        <IconButton onClick={onBack}><ArrowBack /></IconButton>
                    </Tooltip>
                    <Typography variant="h6" component="h2" sx={{ flexGrow: 1 }}>Notebooks</Typography>
                    <Tooltip title="Collapse Panel">
                        <IconButton onClick={onClose}><ChevronLeft /></IconButton>
                    </Tooltip>
                </Box>
                <Divider />
                <Box sx={{ p: 2 }}>
                    <Button variant="contained" startIcon={<Add />} fullWidth onClick={onNewNotebook}>
                        New Notebook
                    </Button>
                </Box>
                <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
                    {isLoading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}><CircularProgress /></Box>
                    ) : (
                        <List dense>
                            {notebooks.map(nb => (
                                <ListItem
                                    key={nb._id} disablePadding
                                    secondaryAction={
                                        <Tooltip title="Delete Notebook">
                                            <IconButton edge="end" onClick={(e) => { e.stopPropagation(); onDeleteNotebook(nb._id); }}>
                                                <Delete fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    }
                                >
                                    <ListItemButton selected={currentNotebookId === nb._id} onClick={() => onLoadNotebook(nb._id)}>
                                        <ListItemText primary={nb.name} sx={{ '& .MuiListItemText-primary': { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }} />
                                    </ListItemButton>
                                </ListItem>
                            ))}
                        </List>
                    )}
                </Box>
            </Box>
        </motion.div>
    );
};

export default HistoryPanel;