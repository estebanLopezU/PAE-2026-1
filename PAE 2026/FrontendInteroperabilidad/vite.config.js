import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { definirVersion, versionPlugin } from './version.vite.js'
import path from 'path'
import tailwindcss from 'tailwindcss'

export default defineConfig({
  plugins: [react(), versionPlugin()],
  define: definirVersion,
  publicDir: 'public',
  build: {
    assetsInclude: ['**/*.mp3']
  },
  // PostCSS embebido (equivale a postcss.config.js; evita errores de lectura con OneDrive)
  css: {
    postcss: {
      plugins: [tailwindcss()],
    },
  },
  // Pruebas unitarias (npm test)
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true
      }
    }
  }
})