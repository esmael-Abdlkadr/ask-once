import { createApp } from './create-app.js';
import { migratePostgres } from './db/postgres.js';
import { readSettings } from './settings.js';

const { DATABASE_URL, PORT } = readSettings();
if (DATABASE_URL) {
  await migratePostgres(DATABASE_URL);
}
const app = await createApp();
app.enableShutdownHooks();
await app.listen(PORT);
