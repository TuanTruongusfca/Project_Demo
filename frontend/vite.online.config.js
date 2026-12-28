import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Builds the browser-only demo into ../docs. Relative paths let it run on any static host.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'online-entry',
      transformIndexHtml: { order: 'pre', handler: (html) => html.replace('/src/main.jsx', '/src/main.online.jsx') },
    },
  ],
  build: { outDir: '../docs', emptyOutDir: false },
})
