import { config } from 'dotenv';
import { z } from 'zod';

config({ quiet: true });

const originPattern = /^https?:\/\/[^/?#]+$/;

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    normalized === '0.0.0.0'
  );
}

function isPublicHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !isLoopbackHostname(url.hostname);
  } catch {
    return false;
  }
}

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
  SSLCOMMERZ_STORE_ID: z
    .string()
    .trim()
    .optional()
    .transform((value) => value || undefined),
  SSLCOMMERZ_STORE_PASS: z
    .string()
    .optional()
    .transform((value) => value || undefined),
  SSLCOMMERZ_STORE_IS_LIVE: z
    .preprocess(
      (value) => {
        if (value === undefined) return 'false';
        return typeof value === 'string' ? value.trim().toLowerCase() : value;
      },
      z.enum(['true', 'false'], {
        error: 'SSLCOMMERZ_STORE_IS_LIVE must be true or false',
      }),
    )
    .transform((value) => value === 'true'),
  SSLCOMMERZ_IPN_URL: z
    .string()
    .trim()
    .optional()
    .refine((value) => !value || isHttpUrl(value), {
      error: 'SSLCOMMERZ_IPN_URL must be a valid http(s) URL',
    })
    .transform((value) => value || undefined),
  FUNDING_CURRENCY: z
    .string()
    .trim()
    .default('BDT')
    .transform((value) => value.toUpperCase())
    .refine((value) => value === 'BDT', {
      error: 'FUNDING_CURRENCY must be BDT',
    }),
  FUNDING_MIN_AMOUNT: z.coerce
    .number({ error: 'FUNDING_MIN_AMOUNT must be a number' })
    .positive('FUNDING_MIN_AMOUNT must be positive')
    .default(1),
  FUNDING_MAX_AMOUNT: z.coerce
    .number({ error: 'FUNDING_MAX_AMOUNT must be a number' })
    .positive('FUNDING_MAX_AMOUNT must be positive')
    .default(100000),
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
}).superRefine((values, context) => {
  if (values.FUNDING_MIN_AMOUNT > values.FUNDING_MAX_AMOUNT) {
    context.addIssue({
      code: 'custom',
      path: ['FUNDING_MIN_AMOUNT'],
      message: 'FUNDING_MIN_AMOUNT must be less than or equal to FUNDING_MAX_AMOUNT',
    });
  }

  const hasPaymentCredentials = Boolean(
    values.SSLCOMMERZ_STORE_ID && values.SSLCOMMERZ_STORE_PASS,
  );
  const requiresPublicHttpsIpn =
    hasPaymentCredentials &&
    (values.SSLCOMMERZ_STORE_IS_LIVE || values.NODE_ENV === 'production');

  if (requiresPublicHttpsIpn) {
    const ipnUrl =
      values.SSLCOMMERZ_IPN_URL ??
      `${values.BETTER_AUTH_URL}/api/v1/funds/sslcommerz/ipn`;

    if (!isPublicHttpsUrl(ipnUrl)) {
      context.addIssue({
        code: 'custom',
        path: ['SSLCOMMERZ_IPN_URL'],
        message:
          'SSLCOMMERZ_IPN_URL must be a publicly reachable HTTPS URL in production/live mode (configure SSLCOMMERZ_IPN_URL or use a public HTTPS BETTER_AUTH_URL)',
      });
    }
  }
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(values: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(values);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  return result.data;
}

export const env: Env = parseEnv();
