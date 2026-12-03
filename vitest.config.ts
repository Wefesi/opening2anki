import { defineConfig } from 'vitest/config';

// Root config: only the repository scripts. Each workspace has its own config.
export default defineConfig({
  test: {
    include: ['scripts/**/*.test.ts'],
  },
});
