import { migratePostgres } from './db/postgres.js';
import { readSettings } from './settings.js';

const { DATABASE_URL } = readSettings();
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is empty.');
}
await migratePostgres(DATABASE_URL);
console.log('The database is ready.');
