import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { migratePostgres } from './db/postgres.js';
import { readSettings } from './settings.js';

export async function createApp(): Promise<NestExpressApplication> {
  const { DATABASE_URL } = readSettings();
  if (DATABASE_URL) {
    await migratePostgres(DATABASE_URL);
  }
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.disable('x-powered-by');
  app.use(helmet());
  app.useBodyParser('json', { limit: '1mb' });
  return app;
}
