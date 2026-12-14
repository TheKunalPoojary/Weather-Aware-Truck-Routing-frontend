/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // In dev, forward API calls to Django so the browser sees one origin.
    proxy: { '/api': 'http://localhost:8000' },
  },
  optimizeDeps: {
    // maplibre-gl v6 loads its worker relative to its own module URL;
    // Vite's dependency pre-bundling breaks that path in dev.
    exclude: ['maplibre-gl'],
  },
  build: {
    // maplibre-gl alone is ~1.1 MB minified and already in its own chunk.
    chunkSizeWarningLimit: 1300,
  },
  test: {
    environment: 'node',
  },
})
