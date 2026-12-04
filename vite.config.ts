/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: { port: 3000 },
  // The deploy script syncs build/ to S3
  build: { outDir: 'build' },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
