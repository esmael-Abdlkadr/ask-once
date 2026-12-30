import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const api = 'http://localhost:3210';
const web = 'http://localhost:5510';
const online = process.env.ONLINE_URL;
const root = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results',
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  expect: { timeout: 6_000 },
  use: {
    baseURL: online ?? web,
    channel: 'chrome',
    timezoneId: 'Africa/Addis_Ababa',
    viewport: { width: 1512, height: 860 },
    screenshot: 'only-on-failure',
  },
  webServer: online
    ? []
    : [
        {
          command: 'node apps/api/dist/main.js',
          cwd: root,
          env: { PORT: '3210', DATA_FOLDER: '', GEMINI_API_KEY: '' },
          port: 3210,
        },
        {
          command: 'pnpm exec vite build && pnpm exec vite preview --port 5510',
          cwd: `${root}/apps/web`,
          env: { API_URL: api },
          url: web,
        },
      ],
});
