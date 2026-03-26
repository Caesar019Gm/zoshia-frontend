// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
  'react-vendor': ['react', 'react-dom', 'react-router-dom'],
  'charts': ['recharts'],
  'qrcode': ['qrcode.react'],
  'utils': ['axios', 'react-hot-toast'],
  'xlsx': ['xlsx'],                    // ← agregar// ← agregar si lo usas
  'google': ['@react-oauth/google'],   // ← agregar
},
      }
    }
  }
})