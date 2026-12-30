import { z } from 'zod';

const emptyAsMissing = (value: unknown) => (value === '' ? undefined : value);

const settingsSchema = z.object({
  PORT: z.coerce.number().int().default(3200),
  DATABASE_URL: z.preprocess(emptyAsMissing, z.url().optional()),
  DATA_FOLDER: z.string().default('data/postgres'),
  GEMINI_API_KEY: z.preprocess(emptyAsMissing, z.string().optional()),
});

export type Settings = z.infer<typeof settingsSchema>;

export function readSettings(environment: NodeJS.ProcessEnv = process.env): Settings {
  return settingsSchema.parse(environment);
}
