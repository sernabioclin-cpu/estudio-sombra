import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/estudio-sombra/',   // <-- nombre exacto de tu repositorio GitHub
})
