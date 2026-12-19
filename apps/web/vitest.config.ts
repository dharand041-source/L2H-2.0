import path from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@learn2hire/types': path.resolve(__dirname, '../../packages/types/src'),
      '@learn2hire/validation': path.resolve(__dirname, '../../packages/validation/src'),
      '@learn2hire/design-system': path.resolve(__dirname, '../../packages/design-system/src'),
    },
  },
});
