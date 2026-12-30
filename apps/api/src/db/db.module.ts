import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { readSettings } from '../settings.js';
import type { OpenDatabase } from './database.js';
import { openPostgres } from './postgres.js';

export const OPEN_DATABASE = Symbol('OPEN_DATABASE');
export const DATABASE = Symbol('DATABASE');

@Global()
@Module({
  providers: [
    {
      provide: OPEN_DATABASE,
      useFactory: async () => {
        const { DATABASE_URL, DATA_FOLDER } = readSettings();
        if (DATABASE_URL) {
          return openPostgres(DATABASE_URL);
        }
        const { openBuiltIn } = await import('./built-in.js');
        return openBuiltIn(DATA_FOLDER);
      },
    },
    { provide: DATABASE, useFactory: ({ db }: OpenDatabase) => db, inject: [OPEN_DATABASE] },
  ],
  exports: [DATABASE],
})
export class DbModule implements OnApplicationShutdown {
  constructor(@Inject(OPEN_DATABASE) private readonly database: OpenDatabase) {}

  async onApplicationShutdown(): Promise<void> {
    await this.database.close();
  }
}
