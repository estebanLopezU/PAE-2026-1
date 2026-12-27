import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { definirVersion, versionPlugin } from './version.vite.js'

// Portal de entrada (Landing)
// Puerto fijo: 3000
export default defineConfig({
  plugins: [react(), versionPlugin()],
  define: definirVersion,
  server: {
    port: 3000,
    host: true,
  },
})