import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { definirVersion, versionPlugin } from './version.vite.js'

// Frontend GOVStake 360
// Puerto fijo: 3002 | Proxy API → microservicio GOVStake (8002)
export default defineConfig({
  plugins: [react(), versionPlugin()],
  define: definirVersion,
  // Pruebas unitarias (npm test)
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
  },
  server: {
    port: 3002,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8002',
        changeOrigin: true,
      },
    },
  },
})