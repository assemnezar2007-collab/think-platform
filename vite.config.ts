import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Supports automatic repository base path in GitHub Actions (VITE_BASE_PATH="/<repo-name>/")
// while defaulting to relative './' for local preview and universal static hosting.
const basePath = process.env.VITE_BASE_PATH || './';

export default defineConfig({
  base: basePath,
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
  optimizeDeps: {
    include: ['pdfjs-dist'],
  },
});
