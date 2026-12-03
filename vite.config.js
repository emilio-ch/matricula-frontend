import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// El backend corre en http://localhost:8080 con CORS habilitado para http://localhost:5173
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
})
