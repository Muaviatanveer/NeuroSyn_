import axios from 'axios';
import toast from 'react-hot-toast';
// 1. Create the custom axios instance. We will call it 'api' for clarity.
const api = axios.create({
  // baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000',
  baseURL: 'http://localhost:8000',
  timeout: 600000, // 5-minute timeout for long-running AI tasks
});

// 2. Add the request interceptor to the instance to include the auth token.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    console.log("Token in frontend:", token);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Uploads a SINGLE file to the backend for processing or context.
 * @param {File} file - The file to upload.
 * @returns {Promise<Object>} The file info from the backend.
 */
export const analyzeDocumentStream = async (formData, onData, token) => {
  try {
    // const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/analysis/analyze-document`, {
    const response = await fetch('http://localhost:8000/api/analysis/analyze-document',{
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        // DO NOT set 'Content-Type', the browser does it for FormData
      },
      body: formData,
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.message || 'Analysis request failed.');
    }

    if (!response.body) {
      throw new Error("Response body is empty.");
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      console.log("--- RAW CHUNK RECEIVED FROM SERVER ---");
      console.log(value);
      console.log("------------------------------------");
      buffer += value;
      let boundary = buffer.indexOf('\n\n');
      while (boundary !== -1) {
        const chunk = buffer.substring(0, boundary);
        buffer = buffer.substring(boundary + 2);
        console.log("PARSING EVENT:", chunk);
        const eventLine = chunk.match(/event: (.*)/);
        const dataLine = chunk.match(/data: (.*)/);

        if (eventLine && dataLine) {
          const type = eventLine[1];
          const data = JSON.parse(dataLine[1]);
          onData(type, data); // Call the callback with parsed data
        }
        boundary = buffer.indexOf('\n\n');
      }
    }
  } catch (error) {
    console.error("Document analysis stream error:", error);
    onData('error', { message: error.message });
    throw error; // Re-throw to be caught in the component
  }
};

// 3. Add the response interceptor to handle auth errors.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      // Use a toast message for better UX before redirecting
      toast.error('Session expired. Please log in again.');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// --- NEW FUNCTIONS FOR INSIGHT FEATURE ---

/**
 * Uploads multiple files and directly generates a synthesized insight report.
 * @param {Array<File>} files - An array of File objects from the input.
 * @returns {Promise<Object>} The structured insight report from the AI.
 */
export const generateInsightFromFiles = async (files) => {
  const formData = new FormData();
  // The backend multer expects an array of files under a single field name.
  // Let's call it 'documents' for clarity.
  files.forEach(file => {
    formData.append('documents', file);
  });
  
  // Call the single, powerful endpoint. Note the correct plural '/api/files/'.
  // This endpoint is defined in file.js, which we need to adjust slightly.
  const res = await api.post('/api/files/insights', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  
  return res.data;
};

// 4. Export the configured instance as the DEFAULT export.
export default api;