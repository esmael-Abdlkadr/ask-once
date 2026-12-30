import { execFileSync } from 'node:child_process';
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = `${root}.vercel/output`;
const api = `${output}/functions/api.func`;
const page = `${output}/static`;
const phonePage = '/phone';
const handler = 'api/dist/index.mjs';

const securityHeaders = {
  'content-security-policy': [
    "default-src 'self'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
  'permissions-policy': 'camera=(), geolocation=(), microphone=(self)',
  'referrer-policy': 'no-referrer',
  'strict-transport-security': 'max-age=63072000',
  'x-content-type-options': 'nosniff',
};
const forever = { 'cache-control': 'public, max-age=31536000, immutable' };

const missingOnPurpose = [
  '*/built-in.js',
  '@nestjs/microservices',
  '@nestjs/websockets',
  'class-transformer',
  'class-validator',
  'pg-native',
];

function run(folder: string, args: string[], environment: NodeJS.ProcessEnv = {}): void {
  execFileSync('pnpm', ['exec', ...args], {
    cwd: `${root}${folder}`,
    env: { ...process.env, ...environment },
    stdio: 'inherit',
  });
}

await rm(output, { recursive: true, force: true });
await mkdir(api, { recursive: true });

run('apps/web', ['vite', 'build'], { VITE_PHONE_PAGE: phonePage });
run('apps/phone', ['expo', 'export', '--platform', 'web', '--output-dir', 'dist']);
await cp(`${root}apps/web/dist`, page, { recursive: true });
await cp(`${root}apps/phone/dist`, `${page}${phonePage}`, { recursive: true });

await build({
  entryPoints: [`${root}apps/api/dist/online.js`],
  outfile: `${api}/${handler}`,
  bundle: true,
  platform: 'node',
  target: 'node26',
  format: 'esm',
  keepNames: true,
  external: missingOnPurpose,
  banner: {
    js: "import { createRequire as makeRequire } from 'node:module'; const require = makeRequire(import.meta.url);",
  },
});

await cp(`${root}apps/api/drizzle`, `${api}/drizzle`, { recursive: true });

const settings = {
  runtime: 'nodejs26.x',
  handler,
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  maxDuration: 30,
  regions: ['fra1'],
};
const routes = [
  { src: '/.*', headers: securityHeaders, continue: true },
  { src: `(${phonePage}/_expo|/assets)/.*`, headers: forever, continue: true },
  { src: '/api/.*', dest: '/api' },
  { handle: 'filesystem' },
  { src: `${phonePage}(/.*)?`, dest: `${phonePage}/index.html` },
  { src: '/.*', dest: '/index.html' },
];
await writeFile(`${api}/.vc-config.json`, JSON.stringify(settings, null, 2));
await writeFile(`${output}/config.json`, JSON.stringify({ version: 3, routes }, null, 2));
