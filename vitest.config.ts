import { defineConfig } from 'vitest/config';

// The date logic is written for Florida, and its tests step across clock
// changes, so they must not depend on where the machine running them is.
process.env.TZ = 'America/New_York';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
    testTimeout: 30_000,
  },
});
