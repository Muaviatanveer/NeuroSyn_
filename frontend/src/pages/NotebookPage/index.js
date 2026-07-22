import React, { useState } from 'react';
// eslint-disable-next-line
import { Box, IconButton } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useNotebookManager } from './useNotebookManager';
import { AnimatePresence } from 'framer-motion';
// eslint-disable-next-line
import MenuOpenIcon from '@mui/icons-material/MenuOpen';

// Component Imports
import HistoryPanel from './components/HistoryPanel';
import NotebookHeader from './components/NotebookHeader';
import CellTabs from './components/CellTabs';
import ActiveCell from './components/ActiveCell';
import LivePreview from './components/LivePreview';
import MatrixBackground from './components/MatrixBackground'; // ✅ CORRECTED IMPORT

const NotebookPage = () => {
    const navigate = useNavigate();
    const notebookManager = useNotebookManager();
    const [isHistoryPanelOpen, setIsHistoryPanelOpen] = useState(true);

    const { cells, activeCell } = notebookManager;

    const { htmlContent, cssContent } = React.useMemo(() => {
        const html = cells.filter(c => c.language === 'html').map(c => c.content).join('\n');
        const css = cells.filter(c => c.language === 'css').map(c => c.content).join('\n');
        return { htmlContent: html, cssContent: css };
    }, [cells]);

    const showPreview = htmlContent || cssContent;

    return (
            <Box sx={{ display: 'flex', height: '100vh', color: 'text.primary' }}>
            <MatrixBackground /> {/* ✅ CORRECTED COMPONENT USAGE */}
            
            <AnimatePresence>
                {isHistoryPanelOpen && (
                    <HistoryPanel
                        notebooks={notebookManager.notebooks}
                        isLoading={notebookManager.isHistoryLoading}
                        currentNotebookId={notebookManager.currentNotebook?._id}
                        onLoadNotebook={notebookManager.handleLoadNotebook}
                        onNewNotebook={notebookManager.handleNewNotebook}
                        onDeleteNotebook={notebookManager.handleDeleteNotebook}
                        onBack={() => navigate('/dashboard')}
                        onClose={() => setIsHistoryPanelOpen(false)}
                    />
                )}
            </AnimatePresence>

            <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 1 }}>
                <NotebookHeader
                    currentNotebook={notebookManager.currentNotebook}
                    onNameChange={(name) => notebookManager.setCurrentNotebook(prev => ({ ...prev, name }))}
                    onSave={notebookManager.handleSaveNotebook}
                    isSaving={notebookManager.isAnyCellRunning}
                    isHistoryOpen={isHistoryPanelOpen}
                    onToggleHistory={() => setIsHistoryPanelOpen(!isHistoryPanelOpen)}
                />
                <CellTabs
                    cells={notebookManager.cells}
                    activeCellId={notebookManager.activeCellId}
                    onTabClick={(id) => notebookManager.setActiveCellId(id)}
                    onTabClose={notebookManager.deleteCell}
                    onAddTab={() => notebookManager.addNewTabCell(activeCell?.language)}
                    onRenameCell={(id, name) => notebookManager.updateCell(id, { name })}
                />
                <Box sx={{ flexGrow: 1, overflowY: 'auto', p: { xs: 1, sm: 2 } }}>
                    {activeCell ? <ActiveCell cell={activeCell} manager={notebookManager} /> : <Box>Select or create a cell to begin.</Box>}
                </Box>
            </Box>
            
            {showPreview && <LivePreview htmlCode={htmlContent} cssCode={cssContent} />}
        </Box>
    );
};

export default NotebookPage;