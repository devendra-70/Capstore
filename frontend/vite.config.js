import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173, // Explicitly set the port
    proxy: {
      // This is the rule that fixes the 404 error
      '/api': {
        // Forward any request that starts with /api to your Spring Boot backend
        target: 'http://localhost:8080',

        // This is crucial for preventing CORS errors from the backend
        changeOrigin: true,
      },
    },
  },
})