import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Local stand-in for the Vercel /api rewrite (see vercel.json), so dev and
// production both reach the backend through the same origin.
const BACKEND_DEV_URL = 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: BACKEND_DEV_URL,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
