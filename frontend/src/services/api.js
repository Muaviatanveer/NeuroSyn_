import axios from 'axios';
import toast from 'react-hot-toast';

// Hardcoded full base URL for all requests
const BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 300000, // 5-minute timeout
});

// Attach token (if available) to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Global error handler
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      toast.error('Session expired. Please log in again.');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// --- FILE UPLOAD / INSIGHT FEATURES ---
export const uploadPdfAndExtractText = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const res = await axios.post(`${BASE_URL}/file/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return {
    title: res.data.file.name,
    text: res.data.file.extractedText,
  };
};

export const getInsightFromPdfs = async (documents) => {
  const res = await axios.post(`${BASE_URL}/insight/from-pdfs`, { documents });
  return res.data;
};

export const generateAndSaveInsight = async (files) => {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));

  const res = await axios.post(`${BASE_URL}/insight/generate-and-save`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return res.data;
};

// --- NOTEBOOK FEATURES ---
export const executeCode = async ({ code, language }) => {
  const res = await axios.post(`${BASE_URL}/notebook/execute`, { code, language });
  return res.data;
};

export const getAIExplanation = async ({ code, output }) => {
  const res = await axios.post(`${BASE_URL}/notebook/ask`, { code, output });
  return res.data;
};

// --- NOTEBOOK DATABASE ACTIONS ---
export const createNotebook = async (notebookData) => {
  const res = await axios.post(`${BASE_URL}/notebook`, notebookData);
  toast.success(`Notebook "${res.data.name}" created!`);
  return res.data;
};

export const updateNotebook = async (id, notebookData) => {
  const res = await axios.put(`${BASE_URL}/notebook/${id}`, notebookData);
  toast.success(`Notebook "${res.data.name}" saved!`);
  return res.data;
};

export const getUserNotebooks = async () => {
  const res = await axios.get(`${BASE_URL}/notebook/all`);
  return res.data;
};

export const getNotebookById = async (id) => {
  const res = await axios.get(`${BASE_URL}/notebook/${id}`);
  return res.data;
};

export const deleteNotebook = async (id) => {
  const res = await axios.delete(`${BASE_URL}/notebook/${id}`);
  toast.success('Notebook deleted.');
  return res.data;
};

// --- SUBSCRIPTION ---
export const fetchSubscription = async () => {
  const res = await axios.get(`${BASE_URL}/payment/subscription`);
  return res.data;
};

export const getSketchUsage = async () => {
  const res = await api.get('/sketch/usage');
  return res.data;
};

// Sketch-to-Code: Generate code from image
export const generateCodeFromSketch = async (formData) => {
  const res = await api.post('/sketch/generate', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export default api;