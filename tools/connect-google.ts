import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { appendFile, chmod, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const root = fileURLToPath(new URL('..', import.meta.url));
const environment = `${root}.env`;
const returnPath = '/google';
const [, , clientFile] = process.argv;

const clientSchema = z.object({
  web: z.object({
    client_id: z.string().endsWith('.apps.googleusercontent.com'),
    client_secret: z.string().min(10),
    redirect_uris: z.array(z.url()),
  }),
});

if (!clientFile) {
  throw new Error('Please name the file from Google.');
}
const { web } = clientSchema.parse(JSON.parse(await readFile(clientFile, 'utf8')));
const addresses = web.redirect_uris.map((uri) => new URL(uri));
const online = addresses.find(({ protocol }) => protocol === 'https:');
const isComplete = addresses.every(({ pathname }) => pathname === returnPath);
if (!online || !isComplete) {
  throw new Error(`Google needs the online address of the app with ${returnPath}.`);
}

function settingsFor(publicUrl: string): [string, string][] {
  return [
    ['PUBLIC_URL', publicUrl],
    ['GOOGLE_CLIENT_ID', web.client_id],
    ['GOOGLE_CLIENT_SECRET', web.client_secret],
    ['SECRET_KEY', randomBytes(32).toString('base64')],
  ];
}

const saved = existsSync(environment) ? await readFile(environment, 'utf8') : '';
if (/^GOOGLE_CLIENT_ID=./m.test(saved)) {
  console.log('This computer is already connected.');
} else {
  const lines = settingsFor('http://localhost:5500').map(([name, value]) => `${name}=${value}`);
  await appendFile(environment, `\n${lines.join('\n')}\n`, { mode: 0o600 });
  await chmod(environment, 0o600);
  console.log('This computer is connected.');
}

for (const [name, value] of settingsFor(online.origin)) {
  execFileSync('vercel', ['env', 'add', name, 'production', '--sensitive'], {
    cwd: root,
    input: value,
    stdio: ['pipe', 'ignore', 'ignore'],
  });
  console.log(`${name} is online.`);
}
