/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    // jsdom for the React smoke tests; the pure engine tests run fine in it too.
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
});
