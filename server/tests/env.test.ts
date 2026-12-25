import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('dotenv', () => ({
  config: () => ({ parsed: {} }),
}));

const baseEnv = {
  NODE_ENV: 'test',
  PORT: '5000',
  LOG_LEVEL: 'silent',
  CLIENT_ORIGIN: 'http://localhost:3000',
  BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-1234',
  BETTER_AUTH_URL: 'http://localhost:5000',
  DB_USER: 'test-user',
  DB_PASSWORD: 'test-password',
  MONGODB_DB_NAME: 'blood-donation-test',
};

const managedKeys = [
  ...Object.keys(baseEnv),
  'SSLCOMMERZ_STORE_ID',
  'SSLCOMMERZ_STORE_PASS',
  'SSLCOMMERZ_STORE_IS_LIVE',
  'SSLCOMMERZ_IPN_URL',
  'FUNDING_CURRENCY',
  'FUNDING_MIN_AMOUNT',
  'FUNDING_MAX_AMOUNT',
];

const savedEnv = new Map<string, string | undefined>();
let parseEnv: (values?: NodeJS.ProcessEnv) => Record<string, unknown>;

beforeAll(async () => {
  for (const key of managedKeys) {
    savedEnv.set(key, process.env[key]);
  }
  for (const [key, value] of Object.entries(baseEnv)) {
    process.env[key] = value;
  }
  for (const key of managedKeys) {
    if (!(key in baseEnv)) {
      delete process.env[key];
    }
  }

  const module = await import('../src/config/env.js');
  parseEnv = module.parseEnv as unknown as (values?: NodeJS.ProcessEnv) => Record<string, unknown>;
});

afterAll(() => {
  for (const key of managedKeys) {
    const value = savedEnv.get(key);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

describe('environment validation hardening', () => {
  it('allows the application to configure itself without payment credentials', () => {
    const parsed = parseEnv({ ...baseEnv });

    expect(parsed.SSLCOMMERZ_STORE_ID).toBeUndefined();
    expect(parsed.SSLCOMMERZ_STORE_PASS).toBeUndefined();
    expect(parsed.SSLCOMMERZ_STORE_IS_LIVE).toBe(false);
    expect(parsed.FUNDING_CURRENCY).toBe('BDT');
    expect(parsed.FUNDING_MIN_AMOUNT).toBe(1);
    expect(parsed.FUNDING_MAX_AMOUNT).toBe(100000);
  });

  it('allows local HTTP IPN URLs in development/test sandbox mode', () => {
    const parsed = parseEnv({
      ...baseEnv,
      SSLCOMMERZ_STORE_ID: 'sandbox-store',
      SSLCOMMERZ_STORE_PASS: 'sandbox-pass',
      SSLCOMMERZ_STORE_IS_LIVE: 'false',
      SSLCOMMERZ_IPN_URL: 'http://localhost:5000/api/v1/funds/sslcommerz/ipn',
    });

    expect(parsed.SSLCOMMERZ_STORE_IS_LIVE).toBe(false);
    expect(parsed.SSLCOMMERZ_IPN_URL).toBe('http://localhost:5000/api/v1/funds/sslcommerz/ipn');
  });

  it.each([
    ['production with HTTP IPN', { ...baseEnv, NODE_ENV: 'production', SSLCOMMERZ_STORE_ID: 'id', SSLCOMMERZ_STORE_PASS: 'pass', SSLCOMMERZ_IPN_URL: 'http://api.example.com/api/v1/funds/sslcommerz/ipn' }],
    ['production with loopback HTTPS IPN', { ...baseEnv, NODE_ENV: 'production', SSLCOMMERZ_STORE_ID: 'id', SSLCOMMERZ_STORE_PASS: 'pass', SSLCOMMERZ_IPN_URL: 'https://localhost:5000/api/v1/funds/sslcommerz/ipn' }],
    ['live mode with HTTP IPN', { ...baseEnv, SSLCOMMERZ_STORE_ID: 'id', SSLCOMMERZ_STORE_PASS: 'pass', SSLCOMMERZ_STORE_IS_LIVE: 'true', SSLCOMMERZ_IPN_URL: 'http://api.example.com/api/v1/funds/sslcommerz/ipn' }],
  ])('rejects %s', (_label, values) => {
    expect(() => parseEnv(values)).toThrow(/SSLCOMMERZ_IPN_URL must be a publicly reachable HTTPS URL/);
  });

  it('accepts a public HTTPS IPN URL in production/live mode', () => {
    const parsed = parseEnv({
      ...baseEnv,
      NODE_ENV: 'production',
      SSLCOMMERZ_STORE_ID: 'id',
      SSLCOMMERZ_STORE_PASS: 'pass',
      SSLCOMMERZ_STORE_IS_LIVE: 'true',
      SSLCOMMERZ_IPN_URL: 'https://api.example.com/api/v1/funds/sslcommerz/ipn',
    });

    expect(parsed.SSLCOMMERZ_STORE_IS_LIVE).toBe(true);
    expect(parsed.SSLCOMMERZ_IPN_URL).toBe('https://api.example.com/api/v1/funds/sslcommerz/ipn');
  });
});
