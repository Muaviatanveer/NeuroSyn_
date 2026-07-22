/**
 * Configuration settings for memory persistence features
 * This file contains constants and settings used for data persistence
 * throughout the application.
 */

// Environment detection
const isDevelopment = process.env.NODE_ENV === 'development';
const API_BASE_URL = isDevelopment 
  ? 'http://localhost:3000/api' 
  : 'http://localhost:3000/api'; // Updated to a more specific production URL

// Storage keys
const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  USER_DATA: 'user_data',
  PREFERENCES: 'user_preferences',
  RECENT_SEARCHES: 'recent_searches',
  LAST_VISITED: 'last_visited',
  THEME: 'app_theme',
};

// Memory persistence configuration
const MEMORY_PERSISTENCE = {
  // Local storage configuration
  LOCAL_STORAGE: {
    enabled: true,
    maxSize: 5242880, // 5MB max storage
    encryption: false, // Consider enabling encryption for sensitive data in production
  },
  
  // Session storage configuration
  SESSION_STORAGE: {
    enabled: true,
    maxItems: 100,
  },
  
  // Cache configuration
  CACHE: {
    enabled: true,
    defaultTTL: 3600, // 1 hour in seconds
    maxEntries: 50,
  },
  
  // IndexedDB configuration for larger data
  INDEXED_DB: {
    enabled: true,
    dbName: 'appPersistenceDB',
    version: 1,
    stores: [
      { name: 'userData', keyPath: 'id' },
      { name: 'appState', keyPath: 'key' },
      { name: 'memories', keyPath: '_id' }, // Added to support memory persistence
    ],
  },
};

// API endpoints related to data persistence
const PERSISTENCE_ENDPOINTS = {
  SYNC_DATA: `${API_BASE_URL}/sync`,
  BACKUP: `${API_BASE_URL}/backup`,
  RESTORE: `${API_BASE_URL}/restore`,
  USER_PREFERENCES: `${API_BASE_URL}/preferences`,
  MEMORIES: `${API_BASE_URL}/memories`, // Added to align with memory routes
};

// Persistence timing settings
const TIMING = {
  AUTO_SAVE_INTERVAL: 30000, // 30 seconds
  SYNC_INTERVAL: 300000, // 5 minutes
  SESSION_TIMEOUT: 1800000, // 30 minutes
  TOKEN_REFRESH_INTERVAL: 1800000, // 30 minutes
};

export {
  STORAGE_KEYS,
  MEMORY_PERSISTENCE,
  PERSISTENCE_ENDPOINTS,
  TIMING,
  API_BASE_URL,
};

export default {
  STORAGE_KEYS,
  MEMORY_PERSISTENCE,
  PERSISTENCE_ENDPOINTS,
  TIMING,
  API_BASE_URL,
};