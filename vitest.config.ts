import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'dist', '.next'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['**/*.d.ts', '**/*.spec.ts', '**/node_modules/**'],
    },
  },
  resolve: {
    alias: {
      '@alpha-risk/types': resolve(__dirname, 'libs/shared/types/src/index.ts'),
      '@alpha-risk/validation': resolve(__dirname, 'libs/shared/validation/src/index.ts'),
      '@alpha-risk/db': resolve(__dirname, 'libs/shared/db/src/index.ts'),
      '@alpha-risk/game-theory': resolve(__dirname, 'libs/features/game-theory/src/index.ts'),
      '@alpha-risk/self-healing': resolve(__dirname, 'libs/infrastructure/self-healing/src/index.ts'),
    },
  },
});
