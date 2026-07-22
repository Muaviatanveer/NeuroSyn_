import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import toast from 'react-hot-toast';
import CodeMirror from '@uiw/react-codemirror';
import { okaidia } from '@uiw/codemirror-theme-okaidia';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { java } from '@codemirror/lang-java';
import {
    executeCode,
    createNotebook,
    updateNotebook,
    getUserNotebooks,
    getNotebookById,
    deleteNotebook
} from '../services/api';
import './NotebookPage.css';

const languageExtensions = {
    python: python(),
    javascript: javascript({ jsx: true }),
    html: html(),
    css: css(),
    java: java(),
};

const executableLanguages = ['python', 'javascript', 'java'];

// MODIFIED: Added a 'name' property for tab renaming
const createNewCell = (language = 'python') => ({
    id: uuidv4(),
    name: '', // <-- NEW: For custom tab names
    language,
    content: `# New ${language.charAt(0).toUpperCase() + language.slice(1)} Cell\n`,
    output: '',
    aiExplanation: '',
    isLoading: false,
    isAskingAI: false,
    stdin: '',
});

const LivePreview = ({ htmlCode, cssCode }) => {
    const srcDoc = `
    <html>
    <body>${htmlCode}</body>
    <style>${cssCode}</style>
        </html>
        `;
    return (
        <aside className="preview-panel">
            <div className="preview-header">
                <h2>Live Preview</h2>
            </div>
            <iframe
                srcDoc={srcDoc}
                title="Live HTML/CSS Preview"
                sandbox="allow-scripts"
                frameBorder="0"
                width="100%"
                height="100%"
            />
        </aside>
    );
};

const NotebookPage = () => {
    const [notebooks, setNotebooks] = useState([]);
    const [isHistoryLoading, setIsHistoryLoading] = useState(true);
    const [currentNotebook, setCurrentNotebook] = useState(null);
    const [cells, setCells] = useState([createNewCell()]);
    const [activeCellId, setActiveCellId] = useState(cells[0]?.id || null);
    const [closedCells, setClosedCells] = useState([]); // <-- NEW: State for recently closed cells
    const [isAnyCellRunning, setIsAnyCellRunning] = useState(false);
    const [highlightedExplanationCellId, setHighlightedExplanationCellId] = useState(null);
    const navigate = useNavigate();

    const handleBackClick = () => {
        navigate('/dashboard');
    };

    const activeCell = useMemo(() => {
        return cells.find(cell => cell.id === activeCellId);
    }, [cells, activeCellId]);

    const fetchNotebooks = useCallback(async () => {
        setIsHistoryLoading(true);
        try {
            const userNotebooks = await getUserNotebooks();
            setNotebooks(userNotebooks);
        } catch (error) {
            toast.error("Failed to load notebook history.");
        } finally {
            setIsHistoryLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotebooks();
    }, [fetchNotebooks]);
    
    useEffect(() => {
        if (!activeCellId && cells.length > 0) {
            setActiveCellId(cells[0].id);
        } else if (activeCellId && !cells.some(c => c.id === activeCellId)) {
            setActiveCellId(cells[0]?.id || null);
        }
    }, [cells, activeCellId]);
    
    const handleNewNotebook = () => {
        setCurrentNotebook(null);
        const newCell = createNewCell();
        setCells([newCell]);
        setActiveCellId(newCell.id);
        setClosedCells([]); // Clear closed tabs for new notebook
    };

    const handleLoadNotebook = async (notebookId) => {
        if (isAnyCellRunning) {
            toast.error("Please wait for the current operation to finish.");
            return;
        }
        try {
            const notebookData = await getNotebookById(notebookId);
            const cellsWithDefaults = notebookData.cells.map(c => ({
                ...createNewCell(),
                ...c,
                id: c.id || uuidv4(),
                language: c.language || 'python'
            }));
            const newCells = cellsWithDefaults.length > 0 ? cellsWithDefaults : [createNewCell()];
            setCurrentNotebook(notebookData);
            setCells(newCells);
            setActiveCellId(newCells[0]?.id || null);
            setClosedCells([]); // Clear closed tabs when loading
        } catch (error) {
            toast.error("Failed to load notebook.");
        }
    };
    
    const handleSaveNotebook = async () => {
        const notebookData = {
            name: currentNotebook?.name || 'Untitled Notebook',
            project: currentNotebook?.project || 'Default Project',
            cells: cells.map(({ isLoading, isAskingAI, ...rest }) => rest),
        };

        try {
            const savedNotebook = currentNotebook?._id
                ? await updateNotebook(currentNotebook._id, notebookData)
                : await createNotebook(notebookData);
            setCurrentNotebook(savedNotebook);
            toast.success("Notebook saved!");
            await fetchNotebooks();
        } catch (error) {
            toast.error("Failed to save notebook.");
        }
    };
    
    const handleDeleteNotebook = async (e, notebookId) => {
        e.stopPropagation();
        if (window.confirm('Are you sure you want to delete this notebook?')) {
            try {
                await deleteNotebook(notebookId);
                await fetchNotebooks();
                if (currentNotebook?._id === notebookId) handleNewNotebook();
            } catch (error) {
                toast.error("Failed to delete notebook.");
            }
        }
    };

    useEffect(() => {
        setIsAnyCellRunning(cells.some(cell => cell.isLoading || cell.isAskingAI));
    }, [cells]);

    useEffect(() => {
        if (highlightedExplanationCellId) {
            const timer = setTimeout(() => setHighlightedExplanationCellId(null), 2000);
            return () => clearTimeout(timer);
        }
    }, [highlightedExplanationCellId]);
    
    const updateCell = (id, newValues) => {
        setCells(currentCells =>
            currentCells.map(cell =>
                cell.id === id ? { ...cell, ...newValues } : cell
            )
        );
    };

    const handleUpdateCellContent = useCallback((id, value) => {
        updateCell(id, { content: value });
    }, []);

    const handleLanguageChange = (id, newLanguage) => {
        updateCell(id, { language: newLanguage });
    };

    const addNewTabCell = (language = 'python') => {
        const newCell = createNewCell(language);
        setCells(currentCells => [...currentCells, newCell]);
        setActiveCellId(newCell.id);
    };

    // MODIFIED: `deleteCell` now supports "Restore Closed Tabs" feature
    const deleteCell = (idToDelete) => {
        const indexToDelete = cells.findIndex(c => c.id === idToDelete);
        if (indexToDelete === -1) return;

        const cellToDelete = cells[indexToDelete];
        // NEW: Add to recently closed, keeping a max of 5
        setClosedCells(prev => [cellToDelete, ...prev].slice(0, 5));

        const updatedCells = cells.filter(cell => cell.id !== idToDelete);

        if (updatedCells.length === 0) {
            const newCell = createNewCell();
            setCells([newCell]);
            setActiveCellId(newCell.id);
        } else {
            setCells(updatedCells);
            if (idToDelete === activeCellId) {
                const newActiveIndex = Math.max(0, indexToDelete - 1);
                setActiveCellId(updatedCells[newActiveIndex].id);
            }
        }
    };
    
    // NEW: Function to handle renaming a cell from its tab
    const handleRenameCell = (cellId) => {
        const cell = cells.find(c => c.id === cellId);
        if (!cell) return;
        const newName = prompt("Enter new name for the cell:", cell.name || '');
        if (newName !== null) { // prompt returns null if user cancels
            updateCell(cellId, { name: newName });
        }
    };

    // NEW: Function to restore a closed cell
    const handleRestoreCell = (cellToRestore) => {
        setClosedCells(prev => prev.filter(c => c.id !== cellToRestore.id));
        setCells(prev => [...prev, cellToRestore]);
        setActiveCellId(cellToRestore.id);
    };
    
    const handleRunCell = async (id) => {
        const cell = cells.find(c => c.id === id);
        if (!cell) return;
        updateCell(id, { isLoading: true, output: '' });

        try {
            const result = await executeCode({ code: cell.content, language: cell.language });
            updateCell(id, { output: result.output || '' });
        } catch (error) {
            const errorMsg = error.response?.data?.output || error.response?.data?.msg || "Execution failed.";
            updateCell(id, { output: `Error: ${errorMsg}` });
        } finally {
            updateCell(id, { isLoading: false });
        }
    };

    const handleAskAICell = async (code, output, id) => {
        // ... (this function remains unchanged)
        if (!code) {
            toast.error("Code is missing");
            return;
        }

        const cell = cells.find(c => c.id === id);
        const isStaticLang = ['html', 'css'].includes(cell.language);
        const safeOutput = output || (isStaticLang ? "Static output previewed in browser (HTML/CSS)." : "");

        updateCell(id, { aiExplanation: '', isAskingAI: true });

        try {
            const token = localStorage.getItem('token');
            const response = await fetch("http://localhost:8000/api/notebook/ask", {
                method: "POST",
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
                body: JSON.stringify({ code, output: safeOutput })
            });

            if (!response.ok || !response.body) throw new Error("No response body to stream.");
            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");

            while (true) {
                const { value, done } = await reader.read();
                if (done) {
                     updateCell(id, { isAskingAI: false });
                     break;
                }
                const chunkText = decoder.decode(value, { stream: true });
                chunkText
                .split('data:')
                .filter(Boolean)
                .forEach(raw => {
                    try {
                    const parsed = JSON.parse(raw.trim());
                    if (parsed.type === 'content' && parsed.content) {
                    setCells(prev =>
                        prev.map(c =>
                        c.id === id
                            ? { ...c, aiExplanation: (c.aiExplanation || '') + parsed.content }
                            : c
                        )
                    );
                    } else if (parsed.type === 'done') {
                    updateCell(id, { isAskingAI: false });
                    } else if (parsed.type === 'error') {
                    updateCell(id, { isAskingAI: false, aiExplanation: `⚠️ ${parsed.content}` });
                    } 
                    } catch (err) {
                    console.error("Failed to parse chunk:", raw);
                    }
                });
            }
        } catch (error) {
            console.error("Streaming error:", error);
            updateCell(id, { aiExplanation: "⚠️ Failed to stream AI explanation.", isAskingAI: false });
        }
    };
    
    const handleNameChange = (e) => {
        setCurrentNotebook(prev => ({ ...prev, name: e.target.value }));
    };

    const { htmlContent, cssContent } = useMemo(() => {
        const html = cells.filter(c => c.language === 'html').map(c => c.content).join('\n');
        const css = cells.filter(c => c.language === 'css').map(c => c.content).join('\n');
        return { htmlContent: html, cssContent: css };
    }, [cells]);

    const showPreview = htmlContent || cssContent;
    
    return (
        <div className={`notebook-container notebook-layout ${showPreview ? 'with-preview' : ''}`}>
            <aside className="history-panel">
                {/* ... (history panel JSX remains unchanged) ... */}
                 <div className="history-header">
                    <h2>My Notebooks</h2>
                    <button className="new-notebook-btn" onClick={handleNewNotebook}>+ New Notebook</button>
                </div>
                {isHistoryLoading ? <p>Loading...</p> : (
                    <ul className="notebook-list">
                        {notebooks.map(nb => (
                            <li key={nb._id} className={`notebook-list-item ${currentNotebook?._id === nb._id ? 'active' : ''}`} onClick={() => handleLoadNotebook(nb._id)}>
                                <span className="notebook-list-item-name">{nb.name}</span>
                                <button className="notebook-list-item-delete" onClick={(e) => handleDeleteNotebook(e, nb._id)}>×</button>
                            </li>
                        ))}
                    </ul>
                )}
            </aside>

            <main className="notebook-main">
                <header className="notebook-main-header">
                    <input type="text" value={currentNotebook?.name || 'Untitled Notebook'} onChange={handleNameChange} className="notebook-name-input" />
                    <button onClick={handleSaveNotebook} disabled={isAnyCellRunning} className="save-notebook-btn">Save</button>
                </header>

                {/* --- MODIFIED: TAB BAR with rename and close functionality --- */}
                <div className="cell-tab-bar">
                    {cells.map(cell => (
                        <div
                            key={cell.id}
                            className={`cell-tab ${cell.id === activeCellId ? 'active-tab' : ''}`}
                            onClick={() => setActiveCellId(cell.id)}
                            onDoubleClick={() => handleRenameCell(cell.id)}
                            title={cell.name || `${cell.language} - ${cell.id}`}
                        >
                            <span className="tab-title">{cell.name || `${cell.language.toUpperCase()} - ${cell.id.substring(0, 4)}`}</span>
                            {cells.length > 1 && (
                                <span className="close-tab-btn" onClick={(e) => { e.stopPropagation(); deleteCell(cell.id); }}>
                                    ×
                                </span>
                            )}
                        </div>
                    ))}
                    <div className="cell-tab add-tab" onClick={() => addNewTabCell(activeCell?.language || 'python')}>
                        + Add
                    </div>
                </div>

                {/* --- NEW: "Recently Closed" Bar --- */}
                {closedCells.length > 0 && (
                    <div className="recently-closed-bar">
                        <span>Recently Closed:</span>
                        {closedCells.map(closedCell => (
                            <button key={closedCell.id} onClick={() => handleRestoreCell(closedCell)} className="recently-closed-item">
                                {closedCell.name || `${closedCell.language.toUpperCase()} - ${closedCell.id.substring(0, 4)}`}
                            </button>
                        ))}
                    </div>
                )}


                {activeCell && (
                    <div className="cell-container">
                        {/* ... (active cell rendering JSX remains largely unchanged) ... */}
                         <div className="cell-header">
                            <select value={activeCell.language} onChange={(e) => handleLanguageChange(activeCell.id, e.target.value)} className="language-selector">
                                <option value="python">Python</option>
                                <option value="javascript">JavaScript</option>
                                <option value="html">HTML</option>
                                <option value="css">CSS</option>
                                <option value="java">Java</option>
                            </select>
                        </div>

                        <div className="editor-container">
                            <CodeMirror
                                value={activeCell.content}
                                height="auto"
                                minHeight="80px"
                                extensions={[languageExtensions[activeCell.language] || python()]}
                                theme={okaidia}
                                onChange={(value) => handleUpdateCellContent(activeCell.id, value)}
                            />
                        </div>
                        <div className="notebook-top-bar">
                            <button onClick={handleBackClick} className="back-btn">
                                ← Back to Dashboard
                            </button>
                        </div>
                        
                        <div className="cell-controls">
                            <button
                                onClick={() => handleRunCell(activeCell.id)}
                                disabled={isAnyCellRunning || !executableLanguages.includes(activeCell.language)}
                                className="run-btn"
                                title={!executableLanguages.includes(activeCell.language) ? "Execution not supported for this language" : "Run this cell"}
                            >
                                {activeCell.isLoading ? 'Running...' : '► Run Cell'}
                            </button>
                            <button
                                onClick={() => handleAskAICell(activeCell.content, activeCell.output, activeCell.id)}
                                disabled={(!activeCell.output && !['html', 'css'].includes(activeCell.language)) || isAnyCellRunning}
                                className="ai-btn"
                            >
                                {activeCell.isAskingAI ? 'Analyzing...' : '✨ Ask AI'}
                            </button>
                            <button 
                                onClick={() => deleteCell(activeCell.id)} 
                                disabled={isAnyCellRunning || cells.length <= 1} 
                                className="delete-btn"
                            >
                                Delete
                            </button>
                        </div>

                        {activeCell.output && (
                            <div className="output-section">
                                <h2>Output</h2>
                                <pre className="output-box">{activeCell.output}</pre>
                            </div>
                        )}
                        {activeCell.aiExplanation && (
                            <div className="output-section">
                                <h2>AI Explanation</h2>
                                <div
                                    className={`ai-explanation-box 
                                        ${highlightedExplanationCellId === activeCell.id ? 'ai-explanation-highlight' : ''} 
                                        ${activeCell.isAskingAI ? 'ai-explanation-streaming' : ''}`}
                                    dangerouslySetInnerHTML={{ __html: activeCell.aiExplanation.replace(/\n/g, '<br />') }}
                                />
                            </div>
                        )}
                    </div>
                )}
            </main>

            {showPreview && <LivePreview htmlCode={htmlContent} cssCode={cssContent} />}
        </div>
    );
};

export default NotebookPage;