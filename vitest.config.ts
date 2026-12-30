import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      'packages/engine',
      'packages/contract',
      'packages/silk',
      'packages/examples',
      'apps/api',
      'apps/web',
      'apps/phone',
    ],
  },
});
