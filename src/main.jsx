// main.jsx — reemplaza el contenido completo
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';
import { AuthProvider } from './context/AuthContext.jsx';
import { Toaster } from 'react-hot-toast';
import { GoogleOAuthProvider } from '@react-oauth/google';

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#0f172a',
              color: '#e5e7eb',
              border: '1px solid rgba(148,163,184,0.25)',
              borderRadius: '12px',
              fontSize: '14px',
              fontWeight: '600',
              boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
            },
            success: {
              iconTheme: { primary: '#22c55e', secondary: '#0f172a' },
              style: { border: '1px solid rgba(34,197,94,0.35)' },
            },
            error: {
              iconTheme: { primary: '#ef4444', secondary: '#0f172a' },
              style: { border: '1px solid rgba(239,68,68,0.35)' },
            },
          }}
        />
        <App />
      </AuthProvider>
    </GoogleOAuthProvider>
  </BrowserRouter>
);