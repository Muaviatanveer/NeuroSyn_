import React from 'react';
import { Box, TextField, Button, alpha, Tooltip, IconButton, useTheme } from '@mui/material';
import { Save, Menu as MenuIcon } from '@mui/icons-material';

const NotebookHeader = ({ currentNotebook, onNameChange, onSave, isSaving, isHistoryOpen, onToggleHistory }) => {
    const theme = useTheme();
    return (
        <Box sx={{
            p: { xs: 1, sm: 2 }, display: 'flex', alignItems: 'center', gap: 2,
            bgcolor: (theme) => alpha(theme.palette.background.paper, 0.7),
            backdropFilter: 'blur(10px)', borderBottom: 1, borderColor: 'divider'
        }}>
            {!isHistoryOpen && (
                <Tooltip title="Show History Panel">
                    <IconButton onClick={onToggleHistory}>
                        <MenuIcon />
                    </IconButton>
                </Tooltip>
            )}
            <TextField
                variant="standard"
                value={currentNotebook?.name || 'Untitled Notebook'}
                onChange={(e) => onNameChange(e.target.value)}
                sx={{ flexGrow: 1, '& .MuiInput-input': { fontSize: '1.2rem', fontWeight: 'bold' } }}
                InputProps={{ disableUnderline: true }}
            />
            <Button
                variant="contained"
                startIcon={<Save />}
                onClick={onSave}
                disabled={isSaving}
                sx={{
                    background: `linear-gradient(45deg, ${theme.palette.primary.dark}, ${theme.palette.primary.main})`,
                    '&:hover': { opacity: 0.9 }
                }}
            >
                {isSaving ? 'Saving...' : 'Save'}
            </Button>
        </Box>
    );
};

export default NotebookHeader;