import dotenv from 'dotenv';
import path from 'path';
import { defineConfig } from 'vitest/config';

dotenv.config({ path: '.env' });
dotenv.config();

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    exclude: ['node_modules', 'dist', '.next', 'e2e/**'],
    setupFiles: ['./setupTests.ts'],
    include: ['**/*.{test,spec}.ts?(x)'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'server-only': path.resolve(
        __dirname,
        './src/lib/test/mocks/server-only.ts',
      ),
    },
  },
});
