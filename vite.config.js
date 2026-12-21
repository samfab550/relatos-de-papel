import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo, Vite sirve el front (5173) y reenvía la API y los archivos
// subidos al servidor Node (3000), que es quien lee y escribe en data/.
const API = `http://localhost:${process.env.API_PORT || 3000}`

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': API,
      '/uploads': API,
    },
  },
})
