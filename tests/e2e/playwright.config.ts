import { defineConfig } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const api = 'http://localhost:3210';
const web = 'http://localhost:5510';
const google = 'http://127.0.0.1:3211';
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
          command: 'node tests/e2e/pretend-google-server.ts',
          cwd: root,
          env: { PORT: '3211' },
          url: `${google}/sent`,
        },
        {
          command: 'node apps/api/dist/main.js',
          cwd: root,
          env: {
            PORT: '3210',
            DATA_FOLDER: '',
            GEMINI_API_KEY: '',
            PUBLIC_URL: web,
            GOOGLE_CLIENT_ID: 'pretend-client',
            GOOGLE_CLIENT_SECRET: 'pretend-secret',
            SECRET_KEY: randomBytes(32).toString('base64'),
            PRETEND_GOOGLE_URL: google,
          },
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
