import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
/// <reference types="vitest" />

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util', '@s8fy/pptx-converter'],
  },
  worker: {
    format: 'es',
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-pdflib': ['pdf-lib'],
          'vendor-pdfjs': ['pdfjs-dist'],
          'vendor-office': ['mammoth', 'jszip', 'docx-preview'],
          'vendor-data': ['xlsx', 'papaparse'],
          'vendor-image': ['browser-image-compression'],
          'vendor-ocr': ['tesseract.js'],
          'vendor-media': ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
        },
      },
    },
  },
});