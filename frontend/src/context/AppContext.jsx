import React, { createContext, useContext, useState, useEffect } from 'react';
import MemoryService from '../services/memoryService';
import { API_BASE_URL } from '../config/config';

// Create the context
const AppContext = createContext();

// Custom hook to use the context
export const useAppContext = () => useContext(AppContext);

// Provider component
export const AppProvider = ({ children }) => {
  // State for memories
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch all memories
  const fetchMemories = async () => {
    setLoading(true);
    try {
      const data = await MemoryService.getAllMemories();
      setMemories(data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to fetch memories');
      console.error('Error fetching memories:', err);
    } finally {
      setLoading(false);
    }
  };

  // Add a new memory
  const addMemory = async (memoryData) => {
    if (!memoryData?.title || !memoryData?.content) {
      setError('Title and content are required');
      return null;
    }
    setLoading(true);
    try {
      const response = await MemoryService.createMemory(memoryData);
      setMemories([...memories, response]);
      setError(null);
      return response;
    } catch (err) {
      setError(err.message || 'Failed to add memory');
      console.error('Error adding memory:', err);
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Update a memory
  const updateMemory = async (id, memoryData) => {
    if (!id) {
      setError('Memory ID is required');
      return null;
    }
    if (!memoryData?.title && !memoryData?.content && !memoryData?.tags) {
      setError('At least one field (title, content, or tags) is required');
      return null;
    }
    setLoading(true);
    try {
      const response = await MemoryService.updateMemory(id, memoryData);
      setMemories(
        memories.map((memory) => (memory._id === id ? response : memory))
      );
      setError(null);
      return response;
    } catch (err) {
      setError(err.message || 'Failed to update memory');
      console.error('Error updating memory:', err);
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Delete a memory
  const deleteMemory = async (id) => {
    if (!id) {
      setError('Memory ID is required');
      return false;
    }
    setLoading(true);
    try {
      await MemoryService.deleteMemory(id);
      setMemories(memories.filter((memory) => memory._id !== id));
      setError(null);
      return true;
    } catch (err) {
      setError(err.message || 'Failed to delete memory');
      console.error('Error deleting memory:', err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Get a single memory by ID
  const getMemoryById = async (id) => {
    if (!id) {
      setError('Memory ID is required');
      return null;
    }
    setLoading(true);
    try {
      const response = await MemoryService.getMemoryById(id);
      setError(null);
      return response;
    } catch (err) {
      setError(err.message || 'Failed to fetch memory');
      console.error('Error fetching memory:', err);
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Clear all errors
  const clearError = () => setError(null);

  // Load memories when the component mounts
  useEffect(() => {
    fetchMemories();
  }, []);

  // The context value to be provided
  const contextValue = {
    memories,
    loading,
    error,
    fetchMemories,
    addMemory,
    updateMemory,
    deleteMemory,
    getMemoryById,
    clearError,
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export default AppContext;