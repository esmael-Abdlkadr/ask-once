import { fileURLToPath } from 'node:url';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema.js';

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
export type OpenDatabase = { db: Database; close: () => Promise<void> };

export const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));
export const databaseOptions = { schema, casing: 'snake_case' } as const;
