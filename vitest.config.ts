import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Playwright specs (tests/e2e/*.spec.ts) run through `npm run test:e2e`, not vitest.
    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
    environment: 'node'
  }
});
