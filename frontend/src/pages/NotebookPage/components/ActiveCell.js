import React from 'react';
import { Box, Select, MenuItem, Button, IconButton, Paper, Typography, alpha, CircularProgress, Tooltip, useTheme } from '@mui/material';
import { PlayArrow, AutoAwesome, Delete } from '@mui/icons-material';
import CodeMirror from '@uiw/react-codemirror';
import { okaidia } from '@uiw/codemirror-theme-okaidia';
import { python } from '@codemirror/lang-python';
// ... other language imports

const languageExtensions = { python: python(), javascript: () => import('@codemirror/lang-javascript').then(m => m.javascript({ jsx: true })), /* ... */ };
const executableLanguages = ['python', 'javascript', 'java'];

const BlinkingCursor = () => (
    <Box component="span" sx={{ animation: `blink 1s step-start infinite`, '@keyframes blink': { '50%': { opacity: 0 } } }}>|</Box>
);

const ActiveCell = ({ cell, manager }) => {
    const theme = useTheme();
    const { updateCell, handleRunCell, handleAskAI, deleteCell, isAnyCellRunning } = manager;

    const buttonGradientStyle = {
        background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
        boxShadow: `0 0 20px ${alpha(theme.palette.primary.main, 0.4)}`,
        transition: 'transform 0.2s ease-in-out',
        '&:hover': { transform: 'scale(1.03)', boxShadow: `0 0 30px ${alpha(theme.palette.secondary.main, 0.5)}` }
    };

    return (
        <Paper elevation={0} sx={{
            p: 2, borderRadius: 3,
            bgcolor: (theme) => alpha(theme.palette.background.paper, 0.7),
            backdropFilter: 'blur(12px)',
            border: 1, borderColor: alpha(theme.palette.divider, 0.2)
        }}>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1.5 }}>
                <Select
                    size="small"
                    value={cell.language}
                    onChange={(e) => updateCell(cell.id, { language: e.target.value })}
                    sx={{ bgcolor: alpha(theme.palette.background.default, 0.5), '.MuiOutlinedInput-notchedOutline': { borderColor: alpha(theme.palette.divider, 0.3) } }}
                >
                    <MenuItem value="python">Python</MenuItem>
                    <MenuItem value="javascript">JavaScript</MenuItem>
                    <MenuItem value="html">HTML</MenuItem>
                    <MenuItem value="css">CSS</MenuItem>
                    <MenuItem value="java">Java</MenuItem>
                </Select>
            </Box>

            <Box sx={{ borderRadius: 2, overflow: 'hidden' }}>
                 <CodeMirror
                    value={cell.content}
                    height="auto"
                    minHeight="120px"
                    extensions={[languageExtensions[cell.language] || python()]}
                    theme={okaidia}
                    onChange={(value) => updateCell(cell.id, { content: value })}
                />
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 2 }}>
                <Button
                    variant="contained"
                    startIcon={cell.isLoading ? <CircularProgress size={20} color="inherit" /> : <PlayArrow />}
                    onClick={() => handleRunCell(cell.id)}
                    disabled={isAnyCellRunning || !executableLanguages.includes(cell.language)}
                    sx={buttonGradientStyle}
                >
                    {cell.isLoading ? 'Running...' : 'Run Code'}
                </Button>
                <Button
                    variant="contained"
                    startIcon={cell.isAskingAI ? <CircularProgress size={20} color="inherit" /> : <AutoAwesome />}
                    onClick={() => handleAskAI(cell.content, cell.output, cell.id)}
                    disabled={isAnyCellRunning || (!cell.output && !['html', 'css'].includes(cell.language))}
                    sx={buttonGradientStyle}
                >
                    {cell.isAskingAI ? 'Analyzing...' : 'Ask AI'}
                </Button>
                <Tooltip title="Delete Cell">
                    <IconButton onClick={() => deleteCell(cell.id)} disabled={isAnyCellRunning || manager.cells.length <= 1} sx={{ ml: 'auto', bgcolor: alpha(theme.palette.error.main, 0.2), '&:hover': {bgcolor: alpha(theme.palette.error.main, 0.3)} }}>
                        <Delete color="error" />
                    </IconButton>
                </Tooltip>
            </Box>

            {cell.output && (
                <Box sx={{ mt: 2.5 }}>
                    <Typography variant="overline" color="text.secondary">Output</Typography>
                    <Paper variant="outlined" sx={{ p: 2, mt: 1, fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all', bgcolor: alpha(theme.palette.background.default, 0.6) }}>
                        {cell.output}
                    </Paper>
                </Box>
            )}
            
            {cell.aiExplanation && (
                 <Box sx={{ mt: 2.5 }}>
                    <Typography variant="overline" color="text.secondary">AI Explanation</Typography>
                    <Paper variant="outlined" sx={{ p: 2, mt: 1, whiteSpace: 'pre-wrap', wordBreak: 'break-all', bgcolor: alpha(theme.palette.background.default, 0.6), lineHeight: 1.7 }}>
                        <Typography component="div" dangerouslySetInnerHTML={{ __html: cell.aiExplanation.replace(/\n/g, '<br />') }} />
                        {cell.isAskingAI && <BlinkingCursor />}
                    </Paper>
                </Box>
            )}
        </Paper>
    );
};

export default ActiveCell;