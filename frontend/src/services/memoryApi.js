import axios from 'axios';
import { API_BASE_URL, STORAGE_KEYS } from '../config/config';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercept requests to add auth token if available
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Memory API service
const memoryApi = {
  // Get all memories
  getAllMemories: async () => {
    try {
      const response = await apiClient.get('/memories');
      return response.data;
    } catch (error) {
      console.error('Error fetching memories:', error);
      throw error.response?.data || error;
    }
  },

  // Get a single memory by ID
  getMemoryById: async (id) => {
    if (!id) throw new Error('Memory ID is required');
    try {
      const response = await apiClient.get(`/memories/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching memory with id ${id}:`, error);
      throw error.response?.data || error;
    }
  },

  // Create a new memory
  createMemory: async (memoryData) => {
    if (!memoryData?.title || !memoryData?.content) {
      throw new Error('Title and content are required');
    }
    try {
      const response = await apiClient.post('/memories', memoryData);
      return response.data;
    } catch (error) {
      console.error('Error creating memory:', error);
      throw error.response?.data || error;
    }
  },

  // Update an existing memory
  updateMemory: async (id, memoryData) => {
    if (!id) throw new Error('Memory ID is required');
    if (!memoryData?.title && !memoryData?.content && !memoryData?.tags) {
      throw new Error('At least one field (title, content, or tags) is required');
    }
    try {
      const response = await apiClient.put(`/memories/${id}`, memoryData);
      return response.data;
    } catch (error) {
      console.error(`Error updating memory with id ${id}:`, error);
      throw error.response?.data || error;
    }
  },

  // Delete a memory
  deleteMemory: async (id) => {
    if (!id) throw new Error('Memory ID is required');
    try {
      const response = await apiClient.delete(`/memories/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting memory with id ${id}:`, error);
      throw error.response?.data || error;
    }
  },

  // Search memories
  searchMemories: async (query) => {
    if (!query) throw new Error('Search query is required');
    try {
      const response = await apiClient.get('/memories/search', { params: { query } });
      return response.data;
    } catch (error) {
      console.error('Error searching memories:', error);
      throw error.response?.data || error;
    }
  },
};

export default memoryApi;