import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    // The video SDK is one large file. It loads only when a lesson is opened.
    chunkSizeWarningLimit: 8000,
  },
})
