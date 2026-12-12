import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import './index.css';

/**
 * Provider order:
 * 1. BrowserRouter: enables routing hooks inside AuthProvider and layouts.
 * 2. ToastProvider: provides global toast notifications including auth session expiry alerts.
 * 3. AuthProvider: hydrates persisted auth, syncs Axios token/401 handler, and exposes session state.
 */
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>
);
