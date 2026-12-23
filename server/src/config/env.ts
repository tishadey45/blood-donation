import { config } from 'dotenv';
import { z } from 'zod';

config({ quiet: true });

const originPattern = /^https?:\/\/[^/?#]+$/;

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'], {
      error: 'NODE_ENV must be one of: development, test, production',
    })
    .default('development'),
  PORT: z.coerce
    .number({ error: 'PORT must be a number' })
    .int('PORT must be an integer')
    .min(1, 'PORT must be between 1 and 65535')
    .max(65535, 'PORT must be between 1 and 65535')
    .default(5000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'], {
      error: 'LOG_LEVEL must be one of: fatal, error, warn, info, debug, trace, silent',
    })
    .default('info'),
  CLIENT_ORIGIN: z
    .string({
      error: 'CLIENT_ORIGIN is required (for example http://localhost:3000)',
    })
    .trim()
    .min(1, 'CLIENT_ORIGIN is required (for example http://localhost:3000)')
    .refine((value) => originPattern.test(value), {
      error: 'CLIENT_ORIGIN must be an http(s) origin without path, query, or fragment',
    })
    .transform((value) => new URL(value).origin),
  BETTER_AUTH_SECRET: z
    .string({ error: 'BETTER_AUTH_SECRET is required' })
    .min(32, 'BETTER_AUTH_SECRET must be at least 32 characters'),
  BETTER_AUTH_URL: z
    .string({
      error: 'BETTER_AUTH_URL is required (for example http://localhost:5000)',
    })
    .trim()
    .min(1, 'BETTER_AUTH_URL is required (for example http://localhost:5000)')
    .refine((value) => originPattern.test(value), {
      error: 'BETTER_AUTH_URL must be an http(s) origin without path, query, or fragment',
    })
    .transform((value) => new URL(value).origin),
  DB_USER: z
    .string({ error: 'DB_USER is required' })
    .trim()
    .min(1, 'DB_USER is required'),
  DB_PASSWORD: z
    .string({ error: 'DB_PASSWORD is required' })
    .min(1, 'DB_PASSWORD is required'),
  MONGODB_DB_NAME: z
    .string({ error: 'MONGODB_DB_NAME is required' })
    .trim()
    .min(1, 'MONGODB_DB_NAME is required')
    .max(63, 'MONGODB_DB_NAME must be at most 63 characters')
    .refine((value) => !/[/\\. "$*<>:|?]/.test(value), {
      error: 'MONGODB_DB_NAME contains invalid characters',
    }),
});

export type Env = z.infer<typeof envSchema>;

function parseEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  return result.data;
}

export const env: Env = parseEnv();
