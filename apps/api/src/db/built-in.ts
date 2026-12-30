import { mkdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { databaseOptions, migrationsFolder, type OpenDatabase } from './database.js';

export async function openBuiltIn(folder?: string): Promise<OpenDatabase> {
  if (folder) {
    await mkdir(folder, { recursive: true });
  }
  const client = await PGlite.create(folder);
  const db = drizzle(client, databaseOptions);
  await migrate(db, { migrationsFolder });
  return { db, close: () => client.close() };
}
