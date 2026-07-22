import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FormControl, InputLabel, Select, MenuItem, Button, CircularProgress, Box, IconButton } from '@mui/material';
import { Refresh, Delete } from '@mui/icons-material';
import MemoryService from '../services/memoryService';

const MemorySelector = ({ onContextChange, currentContextId }) => {
  const [contexts, setContexts] = useState([]);
  const [selectedContext, setSelectedContext] = useState(currentContextId || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch contexts from the backend
  const fetchContexts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await MemoryService.getAllMemories();
      setContexts(data);
      // Ensure selectedContext is valid
      if (!data.some(context => context._id === selectedContext)) {
        setSelectedContext('');
        onContextChange(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch contexts. Please try again.');
      console.error('Error fetching contexts:', err);
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch and refresh on mount
  useEffect(() => {
    fetchContexts();
  }, []);

  // Update selected context when currentContextId prop changes
  useEffect(() => {
    setSelectedContext(currentContextId || '');
  }, [currentContextId]);

  // Handle context selection change
  const handleContextChange = (event) => {
    const contextId = event.target.value;
    setSelectedContext(contextId);
    const selected = contexts.find(context => context._id === contextId);
    onContextChange(selected || null);
  };

  // Handle context deletion
  const handleDeleteContext = async (contextId) => {
    try {
      setLoading(true);
      await MemoryService.deleteMemory(contextId);
      setContexts(contexts.filter(context => context._id !== contextId));
      if (selectedContext === contextId) {
        setSelectedContext('');
        onContextChange(null);
      }
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to delete context. Please try again.');
      console.error('Error deleting context:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
      <FormControl sx={{ minWidth: 200 }} disabled={loading}>
        <InputLabel id="context-selector-label">Select Context</InputLabel>
        <Select
          labelId="context-selector-label"
          value={selectedContext}
          label="Select Context"
          onChange={handleContextChange}
        >
          <MenuItem value="">
            <em>None</em>
          </MenuItem>
          {contexts.map((context) => (
            <MenuItem key={context._id} value={context._id}>
              {context.title}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      {selectedContext && (
        <IconButton
          color="error"
          onClick={() => handleDeleteContext(selectedContext)}
          disabled={loading}
          title="Delete selected context"
        >
          <Delete />
        </IconButton>
      )}
      <Button
        variant="outlined"
        onClick={fetchContexts}
        disabled={loading}
        startIcon={loading ? <CircularProgress size={20} /> : <Refresh />}
      >
        Refresh
      </Button>
      {error && (
        <Box sx={{ color: 'error.main', ml: 2 }}>
          {error}
        </Box>
      )}
    </Box>
  );
};

export default MemorySelector;