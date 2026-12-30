import { z } from 'zod';

const emptyAsMissing = (value: unknown) => (value === '' ? undefined : value);

const ownComputer = ['localhost', '127.0.0.1'];

const settingsSchema = z.object({
  PORT: z.coerce.number().int().default(3200),
  DATABASE_URL: z.preprocess(emptyAsMissing, z.url().optional()),
  DATA_FOLDER: z.string().default('data/postgres'),
  GEMINI_API_KEY: z.preprocess(emptyAsMissing, z.string().optional()),
  PUBLIC_URL: z.preprocess(emptyAsMissing, z.url().default('http://localhost:5500')),
  GOOGLE_CLIENT_ID: z.preprocess(emptyAsMissing, z.string().optional()),
  GOOGLE_CLIENT_SECRET: z.preprocess(emptyAsMissing, z.string().optional()),
  SECRET_KEY: z.preprocess(
    emptyAsMissing,
    z
      .base64()
      .refine((key) => Buffer.from(key, 'base64').length === 32, 'SECRET_KEY needs 32 bytes.')
      .optional(),
  ),
  PRETEND_GOOGLE_URL: z.preprocess(
    emptyAsMissing,
    z
      .url()
      .refine(
        (url) => ownComputer.includes(new URL(url).hostname),
        'Only for tests on this computer.',
      )
      .optional(),
  ),
});

export type Settings = z.infer<typeof settingsSchema>;

export function readSettings(environment: NodeJS.ProcessEnv = process.env): Settings {
  return settingsSchema.parse(environment);
}
