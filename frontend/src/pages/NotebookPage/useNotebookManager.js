import { useState, useCallback, useEffect, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import toast from 'react-hot-toast';
import {
    executeCode,
    createNotebook,
    updateNotebook,
    getUserNotebooks,
    getNotebookById,
    deleteNotebook,
    // eslint-disable-next-line
    getAIExplanation, // Assuming you move the fetch call to your api service
} from '../../services/api'; // Adjust path as needed

const createNewCell = (language = 'python') => ({
    id: uuidv4(),
    name: '',
    language,
    content: `# New ${language.charAt(0).toUpperCase() + language.slice(1)} Cell\n`,
    output: '',
    aiExplanation: '',
});

export const useNotebookManager = () => {
    const [notebooks, setNotebooks] = useState([]);
    const [isHistoryLoading, setIsHistoryLoading] = useState(true);
    const [currentNotebook, setCurrentNotebook] = useState(null);
    const [cells, setCells] = useState([createNewCell()]);
    const [activeCellId, setActiveCellId] = useState(cells[0]?.id || null);
    const [closedCells, setClosedCells] = useState([]);
    const [isAnyCellRunning, setIsAnyCellRunning] = useState(false);
    
    // Derived state for the active cell
    const activeCell = useMemo(() => cells.find(cell => cell.id === activeCellId), [cells, activeCellId]);
    
    // --- Notebook History Management ---
    const fetchNotebooks = useCallback(async () => {
        setIsHistoryLoading(true);
        try {
            setNotebooks(await getUserNotebooks());
        } catch (error) {
            toast.error("Failed to load notebook history.");
        } finally {
            setIsHistoryLoading(false);
        }
    }, []);

    useEffect(() => { fetchNotebooks(); }, [fetchNotebooks]);

    const handleNewNotebook = () => {
        setCurrentNotebook(null);
        const newCell = createNewCell();
        setCells([newCell]);
        setActiveCellId(newCell.id);
        setClosedCells([]);
    };

    const handleLoadNotebook = useCallback(async (notebookId) => {
        if (isAnyCellRunning) return toast.error("Please wait for the current operation to finish.");
        try {
            const notebookData = await getNotebookById(notebookId);
            const loadedCells = (notebookData.cells?.length > 0) ? notebookData.cells.map(c => ({ ...createNewCell(), ...c })) : [createNewCell()];
            setCurrentNotebook(notebookData);
            setCells(loadedCells);
            setActiveCellId(loadedCells[0]?.id || null);
            setClosedCells([]);
        } catch (error) {
            toast.error("Failed to load notebook.");
        }
    }, [isAnyCellRunning]);
    
    const handleSaveNotebook = async () => {
        const notebookData = {
            name: currentNotebook?.name || 'Untitled Notebook',
            cells: cells,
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
    
    const handleDeleteNotebook = async (notebookId) => {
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

    // --- Cell Management ---
    const updateCell = (id, newValues) => {
        setCells(currentCells => currentCells.map(cell => cell.id === id ? { ...cell, ...newValues } : cell));
    };

    const addNewTabCell = (language = 'python') => {
        const newCell = createNewCell(language);
        setCells(currentCells => [...currentCells, newCell]);
        setActiveCellId(newCell.id);
    };

    const deleteCell = (idToDelete) => {
        const cellToDelete = cells.find(c => c.id === idToDelete);
        if (!cellToDelete) return;

        setClosedCells(prev => [cellToDelete, ...prev].slice(0, 5));
        const updatedCells = cells.filter(cell => cell.id !== idToDelete);

        if (updatedCells.length === 0) {
            handleNewNotebook();
        } else {
            setCells(updatedCells);
            if (idToDelete === activeCellId) {
                const indexToDelete = cells.findIndex(c => c.id === idToDelete);
                const newActiveIndex = Math.max(0, indexToDelete - 1);
                setActiveCellId(updatedCells[newActiveIndex]?.id || null);
            }
        }
    };
    
    const handleRestoreCell = (cellToRestore) => {
        setClosedCells(prev => prev.filter(c => c.id !== cellToRestore.id));
        setCells(prev => [...prev, cellToRestore]);
        setActiveCellId(cellToRestore.id);
    };

    // --- Execution and AI ---
    useEffect(() => {
        const running = cells.some(cell => cell.isLoading || cell.isAskingAI);
        setIsAnyCellRunning(running);
    }, [cells]);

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

    const handleAskAI = async (code, output, id) => {
        const cell = cells.find(c => c.id === id);
        if (!cell) return;

        // Start the loading state
        updateCell(id, { aiExplanation: '', isAskingAI: true });

        try {
            const token = localStorage.getItem('token'); // Get auth token
            const isStaticLang = ['html', 'css'].includes(cell.language);
            const safeOutput = output || (isStaticLang ? "Static output previewed in browser." : "");

            // Use fetch API directly to handle the streaming response
            const response = await fetch("http://localhost:8000/api/notebook/ask", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                },
                body: JSON.stringify({ code, output: safeOutput }),
            });

            if (!response.ok || !response.body) {
                throw new Error("Failed to connect to the AI service.");
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");

            while (true) {
                const { value, done } = await reader.read();
                if (done) break; // Exit loop when stream is finished

                const chunkText = decoder.decode(value, { stream: true });

                // Process each "data: {...}" line in the chunk
                chunkText
                    .split('data:')
                    .filter(Boolean) // Remove empty strings
                    .forEach(rawJson => {
                        try {
                            const parsed = JSON.parse(rawJson.trim());
                            // Only append content of type 'content' to the explanation
                            if (parsed.type === 'content' && parsed.content) {
                                // Use functional update to safely append to the string
                                setCells(prevCells =>
                                    prevCells.map(c =>
                                        c.id === id
                                            ? { ...c, aiExplanation: (c.aiExplanation || '') + parsed.content }
                                            : c
                                    )
                                );
                            }
                        } catch (err) {
                            // Ignore parsing errors which can happen with incomplete chunks
                            console.warn("Could not parse stream chunk:", rawJson);
                        }
                    });
            }
        } catch (error) {
            const errorMsg = error.message || "An unexpected error occurred.";
            updateCell(id, { aiExplanation: `⚠️ ${errorMsg}` });
        } finally {
            // IMPORTANT: Stop the loading state once everything is done
            updateCell(id, { isAskingAI: false });
        }
    };

    return {
        // State
        notebooks, isHistoryLoading, currentNotebook, cells, activeCellId, closedCells, isAnyCellRunning, activeCell,
        // Setters & Handlers
        setCurrentNotebook, setActiveCellId, fetchNotebooks, handleNewNotebook, handleLoadNotebook, handleSaveNotebook, handleDeleteNotebook, updateCell, addNewTabCell, deleteCell, handleRestoreCell, handleRunCell, handleAskAI,
    };
};