import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the frontend (5173) proxies /api to the backend (5000),
// so cookies are first-party and CORS is a non-issue locally.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Split heavy, rarely-changing vendor code into its own chunk so the
        // browser can cache it independently of app code (Recharts is large).
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
        },
      },
    },
  },
});
