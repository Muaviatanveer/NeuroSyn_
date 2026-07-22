import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  ThemeProvider as MuiThemeProvider,
  createTheme,
  CssBaseline,
  Box,
  CircularProgress,
} from '@mui/material';
import {
  CustomThemeProvider,
  useCustomTheme
} from './context/ThemeContext';

// Pages & Components
import AuroraChat from './pages/AuroraChat';
import Landing from './pages/Landing';
import Login from './pages/Login';
import ChatHistory from './pages/ChatHistory';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Pricing from './pages/Pricing';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import InsightFusion from './pages/InsightFusion';
import NotFound from './pages/NotFound';
import NotebookPage from './pages/NotebookPage';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import PremiumRoute from './components/PremiumRoute';
import SketchToCode from './pages/SketchToCode';
import NuclearControlPanel from './pages/NuclearControlPanel/ControlPanel';
import { ModelProvider } from './context/ModelContext';
import AnalysisReportPage from './pages/AnalysisReportPage';
import AnalysisHistory from './pages/AnalysisHistory';

const queryClient = new QueryClient();

function AuthenticatedLayoutWrapper() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

function AppContent() {
  const { theme } = useCustomTheme();
  const { user, loading } = useAuth();

  const muiTheme = createTheme({
    palette: {
      mode: theme,
      primary: { main: '#6366f1', light: '#818cf8', dark: '#4f46e5' },
      secondary: { main: '#f59e0b', light: '#fbbf24', dark: '#d97706' },
      background: {
        default: theme === 'dark' ? '#0f172a' : '#ffffff',
        paper: theme === 'dark' ? '#1e293b' : '#ffffff'
      },
      text: {
        primary: theme === 'dark' ? '#f1f5f9' : '#1e293b',
        secondary: theme === 'dark' ? '#94a3b8' : '#64748b'
      }
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h1: { fontWeight: 700 },
      h2: { fontWeight: 600 },
      h3: { fontWeight: 600 }
    },
    shape: { borderRadius: 12 },
    components: {
      MuiButton: {
        styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } }
      },
      MuiCard: {
        styleOverrides: {
          root: {
            boxShadow:
              theme === 'dark'
                ? '0 4px 6px -1px rgba(0, 0, 0, 0.5)'
                : '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
          }
        }
      }
    }
  });

   if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <MuiThemeProvider theme={muiTheme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          {/* --- Public Routes --- */}
          <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Landing />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
          <Route path="/pricing" element={<Pricing />} />

          {/* --- Standalone Authenticated Routes (Without Main Layout) --- */}
          <Route path="/notebook" element={<PrivateRoute><NotebookPage /></PrivateRoute>} />
          
          {/* --- Main Application Routes (WITH Main Layout) --- */}
          <Route element={<AuthenticatedLayoutWrapper />}>
            <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="/nuclear-control" element={<PrivateRoute><NuclearControlPanel /></PrivateRoute>} />
            <Route path="/chat" element={<PrivateRoute><AuroraChat /></PrivateRoute>} />
            <Route path="/chat/:chatId" element={<PrivateRoute><AuroraChat /></PrivateRoute>} />
            <Route path="/history" element={<PrivateRoute><ChatHistory /></PrivateRoute>} />
            <Route path="/sketch-to-code" element={<PremiumRoute><SketchToCode /></PremiumRoute>} />
            <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
            <Route path="/admin/*" element={<PrivateRoute requiredRole="admin"><Admin /></PrivateRoute>} />
            <Route path="/insightfusion" element={<PremiumRoute><InsightFusion /></PremiumRoute>} />
            
            {/* --- ThirdEye Specific Routes (Now correctly inside the layout) --- */}
            <Route path="/analysis/history" element={<PrivateRoute><AnalysisHistory /></PrivateRoute>} />
            <Route path="/analysis/:reportId" element={<PrivateRoute><AnalysisReportPage /></PrivateRoute>} />
          </Route>
          
          {/* --- 404 Catch-All Route --- */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </MuiThemeProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CustomThemeProvider>
          <ModelProvider>
            <AppContent />
          </ModelProvider>
        </CustomThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}