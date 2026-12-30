import { Logger } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Client, Pool } from 'pg';
import { databaseOptions, migrationsFolder, type OpenDatabase } from './database.js';

const logger = new Logger('Postgres');
const migrationLock = 7_310_420;

export function openPostgres(url: string): OpenDatabase {
  const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 5_000 });
  pool.on('error', ({ message }) => {
    logger.warn(`A resting connection was closed: ${message}`);
  });
  return { db: drizzle(pool, databaseOptions), close: () => pool.end() };
}

export async function migratePostgres(url: string): Promise<void> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('begin');
    await client.query('select pg_advisory_xact_lock($1)', [migrationLock]);
    await migrate(drizzle(client, databaseOptions), { migrationsFolder });
    await client.query('commit');
  } finally {
    await client.end();
  }
}
