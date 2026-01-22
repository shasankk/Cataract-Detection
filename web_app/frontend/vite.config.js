import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Needed for Docker
    port: 5173,
    proxy: {
      '/predict': 'http://127.0.0.1:8000',
      '/report': 'http://127.0.0.1:8000',
    },
    watch: {
      usePolling: true
    }
  }
})
