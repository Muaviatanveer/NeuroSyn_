import React from 'react';
import { Box, Tabs, Tab, IconButton, alpha } from '@mui/material';
import { Close, Add } from '@mui/icons-material';

const CellTabs = ({ cells, activeCellId, onTabClick, onTabClose, onAddTab, onRenameCell }) => {
    const handleRename = (id) => {
        const cell = cells.find(c => c.id === id);
        const newName = prompt("Enter new tab name:", cell.name || "");
        if (newName !== null) onRenameCell(id, newName);
    };

    return (
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: (theme) => alpha(theme.palette.background.default, 0.5) }}>
            <Tabs
                value={activeCellId}
                onChange={(e, newValue) => onTabClick(newValue)}
                variant="scrollable"
                scrollButtons="auto"
                allowScrollButtonsMobile
            >
                {cells.map((cell, index) => (
                    <Tab
                        key={cell.id}
                        value={cell.id}
                        onDoubleClick={() => handleRename(cell.id)}
                        component="div" // To allow custom content
                        label={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <span title={cell.name || cell.language}>{cell.name || `${cell.language.toUpperCase()} ${index + 1}`}</span>
                                {cells.length > 1 && (
                                    <IconButton size="small" component="span" onClick={(e) => { e.stopPropagation(); onTabClose(cell.id); }}>
                                        <Close sx={{ fontSize: '1rem' }} />
                                    </IconButton>
                                )}
                            </Box>
                        }
                    />
                ))}
                <Tab icon={<Add />} onClick={onAddTab} sx={{ minWidth: 'auto' }} />
            </Tabs>
        </Box>
    );
};

export default CellTabs;