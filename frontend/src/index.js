import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import 'regenerator-runtime/runtime';
import axios from 'axios';

// ✅ Axios base URL
axios.defaults.baseURL = 'http://localhost:8000';
axios.defaults.timeout = 180000;

// ✅ Intercept requests and attach token automatically
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// ✅ Expose axios globally if needed (for debugging)
window.axios = axios;

// ✅ Mount React app
const container = document.getElementById('root');
if (!container) {
  console.error('❌ Root container not found');
} else {
  console.log('✅ Root element found, mounting React app...');
  const root = ReactDOM.createRoot(container);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

// Optional: Web Vitals
const reportWebVitals = (onPerfEntry) => {
  if (onPerfEntry && onPerfEntry instanceof Function) {
    import('web-vitals').then(({ getCLS, getFID, getFCP, getLCP, getTTFB }) => {
      getCLS(onPerfEntry);
      getFID(onPerfEntry);
      getFCP(onPerfEntry);
      getLCP(onPerfEntry);
      getTTFB(onPerfEntry);
    });
  }
};
reportWebVitals();
