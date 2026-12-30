import { Logger } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { databaseOptions, migrationsFolder, type OpenDatabase } from './database.js';

const logger = new Logger('Postgres');

export function openPostgres(url: string): OpenDatabase {
  const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 5_000 });
  pool.on('error', ({ message }) => {
    logger.warn(`A resting connection was closed: ${message}`);
  });
  return { db: drizzle(pool, databaseOptions), close: () => pool.end() };
}

export async function migratePostgres(url: string): Promise<void> {
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle(pool, databaseOptions), { migrationsFolder });
  } finally {
    await pool.end();
  }
}
