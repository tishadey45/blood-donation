import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient, ObjectId, type Db } from 'mongodb';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  initializeSslCommerzPayment,
  querySslCommerzTransaction,
  validateSslCommerzPayment,
} from '../src/modules/funding/providers/sslcommerz.client.js';
import { logger } from '../src/lib/logger.js';

const mongoState = vi.hoisted(() => ({
  db: null as unknown as Db,
  client: null as unknown as MongoClient,
}));

const envState = vi.hoisted(() => ({
  NODE_ENV: 'test' as string,
  PORT: 0,
  LOG_LEVEL: 'silent',
  CLIENT_ORIGIN: 'http://localhost:3000',
  BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-1234',
  BETTER_AUTH_URL: 'http://localhost:5000',
  SSLCOMMERZ_STORE_ID: 'test-store-id' as string | undefined,
  SSLCOMMERZ_STORE_PASS: 'test-store-pass' as string | undefined,
  SSLCOMMERZ_STORE_IS_LIVE: false,
  SSLCOMMERZ_IPN_URL: 'http://localhost:5000/api/v1/funds/sslcommerz/ipn' as string | undefined,
  FUNDING_CURRENCY: 'BDT',
  FUNDING_MIN_AMOUNT: 1,
  FUNDING_MAX_AMOUNT: 100000,
  DB_USER: 'test-user',
  DB_PASSWORD: 'test-password',
  MONGODB_DB_NAME: 'blood-donation-test',
}));

const jwtState = vi.hoisted(() => ({
  tokens: new Map<string, string>(),
  verify: async (_token: string): Promise<string> => {
    throw new Error('JWT verifier not initialized');
  },
}));

vi.mock('dotenv', () => ({
  config: () => ({ parsed: {} }),
}));

vi.mock('../src/config/env.js', () => ({
  env: envState,
}));

vi.mock('../src/config/db.js', () => ({
  get db() {
    return mongoState.db;
  },
  get client() {
    return mongoState.client;
  },
  connectToMongoDB: async () => mongoState.client,
  disconnectFromMongoDB: async () => undefined,
}));

vi.mock('../src/auth/jwt.js', () => ({
  verifyAccessToken: (token: string) => jwtState.verify(token),
}));

vi.mock('../src/modules/funding/providers/sslcommerz.client.js', () => ({
  initializeSslCommerzPayment: vi.fn(),
  validateSslCommerzPayment: vi.fn(),
  querySslCommerzTransaction: vi.fn(),
  isSslCommerzConfigured: () =>
    Boolean(envState.SSLCOMMERZ_STORE_ID && envState.SSLCOMMERZ_STORE_PASS),
}));

type Role = 'ADMIN' | 'DONOR' | 'VOLUNTEER';
type AccountStatus = 'ACTIVE' | 'BLOCKED';

interface TestUser {
  id: string;
  name: string;
  email: string;
  district: string;
  upazila: string;
}

let mongod: MongoMemoryServer;
let mongoClient: MongoClient;
let db: Db;
let app: Express;

const createdUserIds: ObjectId[] = [];
const createdFundingIds: ObjectId[] = [];

const initializeMock = vi.mocked(initializeSslCommerzPayment);
const validateMock = vi.mocked(validateSslCommerzPayment);
const queryMock = vi.mocked(querySslCommerzTransaction);

function ensureWindowsMongoRuntimeOnPath(): void {
  if (process.platform !== 'win32') {
    return;
  }

  const requiredDlls = [
    'vcruntime140.dll',
    'vcruntime140_1.dll',
    'msvcp140.dll',
    'msvcp140_1.dll',
  ];
  const hasRuntime = (dir: string): boolean =>
    requiredDlls.every((dll) => existsSync(path.join(dir, dll)));

  const currentPath = process.env.PATH ?? '';
  if (currentPath.split(path.delimiter).some((dir) => dir && hasRuntime(dir))) {
    return;
  }

  const candidates: string[] = [
    path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32'),
  ];

  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const rattlerPackages = path.join(localAppData, 'rattler', 'cache', 'pkgs');
    if (existsSync(rattlerPackages)) {
      for (const entry of readdirSync(rattlerPackages)) {
        if (entry.startsWith('vc14_runtime-')) {
          candidates.push(
            path.join(rattlerPackages, entry, 'Library', 'bin'),
            path.join(rattlerPackages, entry),
          );
        }
      }
    }
  }

  const runtimeDir = candidates.find((dir) => existsSync(dir) && hasRuntime(dir));
  if (runtimeDir) {
    process.env.PATH = `${runtimeDir}${path.delimiter}${currentPath}`;
  }
}

async function createUser(
  role: Role = 'DONOR',
  status: AccountStatus = 'ACTIVE',
): Promise<TestUser> {
  const _id = new ObjectId();
  const name = `Funding User ${_id.toHexString().slice(-4)}`;
  const email = `${_id.toHexString()}@example.com`;

  await db.collection('user').insertOne({
    _id,
    name,
    email,
    image: null,
    role,
    status,
    bloodGroup: 'O+',
    district: 'Dhaka',
    upazila: 'Savar',
    emailVerified: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  createdUserIds.push(_id);

  return { id: _id.toHexString(), name, email, district: 'Dhaka', upazila: 'Savar' };
}

function bearerFor(user: TestUser): string {
  const token = `test-token-${randomUUID()}`;
  jwtState.tokens.set(token, user.id);
  return `Bearer ${token}`;
}

async function readFunding(transactionId: string): Promise<Record<string, unknown> | null> {
  return db.collection('funds').findOne({ transactionId });
}

function providerVerification(overrides: Record<string, unknown> = {}) {
  return {
    apiConnect: 'DONE',
    status: 'VALID',
    transactionId: null,
    validationId: null,
    providerTransactionId: null,
    amount: '100.00',
    currency: 'BDT',
    currencyType: 'BDT',
    riskLevel: '0',
    storeId: 'test-store-id',
    transactionCount: 1,
    ...overrides,
  };
}

async function createPendingFunding(
  user: TestUser,
  amount = 100,
): Promise<{ transactionId: string; fundingId: string }> {
  const response = await request(app)
    .post('/api/v1/funds/give')
    .set('Authorization', bearerFor(user))
    .send({ amount });

  expect(response.status).toBe(201);
  const funding = response.body.data.funding as { id: string; transactionId: string };
  createdFundingIds.push(new ObjectId(funding.id));
  return { transactionId: funding.transactionId, fundingId: funding.id };
}

async function insertFundingDocument(
  user: TestUser,
  overrides: {
    status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELED';
    amountMinor?: number;
    date?: Date | null;
    userName?: string;
    transactionId?: string;
  },
): Promise<ObjectId> {
  const _id = new ObjectId();
  const now = new Date();
  const status = overrides.status;

  await db.collection('funds').insertOne({
    _id,
    userId: new ObjectId(user.id),
    userName: overrides.userName ?? user.name,
    amountMinor: overrides.amountMinor ?? 5000,
    currency: 'BDT',
    status,
    provider: 'SSLCOMMERZ',
    transactionId: overrides.transactionId ?? `FUND-SEED-${_id.toHexString()}`,
    providerTransactionId: status === 'SUCCESS' ? `BANK-${_id.toHexString()}` : null,
    providerValidationId: status === 'SUCCESS' ? `VAL-${_id.toHexString()}` : null,
    date: overrides.date ?? (status === 'SUCCESS' ? now : null),
    paidAt: status === 'SUCCESS' ? now : null,
    failureReason: status === 'FAILED' || status === 'CANCELED' ? 'Seed status' : null,
    createdAt: now,
    updatedAt: now,
  });
  createdFundingIds.push(_id);
  return _id;
}

beforeAll(async () => {
  ensureWindowsMongoRuntimeOnPath();
  mongod = await MongoMemoryServer.create();
  mongoClient = new MongoClient(mongod.getUri());
  await mongoClient.connect();
  db = mongoClient.db('blood-donation-test');
  mongoState.client = mongoClient;
  mongoState.db = db;

  const { HttpError } = await import('../src/lib/http-error.js');
  jwtState.verify = async (token: string) => {
    const userId = jwtState.tokens.get(token);
    if (!userId) {
      throw HttpError.unauthenticated('Invalid or expired token');
    }
    return userId;
  };

  const appModule = await import('../src/app.js');
  app = appModule.default;
}, 300000);

beforeEach(() => {
  envState.NODE_ENV = 'test';
  envState.SSLCOMMERZ_STORE_ID = 'test-store-id';
  envState.SSLCOMMERZ_STORE_PASS = 'test-store-pass';
  envState.SSLCOMMERZ_STORE_IS_LIVE = false;
  envState.SSLCOMMERZ_IPN_URL = 'http://localhost:5000/api/v1/funds/sslcommerz/ipn';

  initializeMock.mockReset();
  validateMock.mockReset();
  queryMock.mockReset();
  initializeMock.mockResolvedValue({
    gatewayPageUrl: 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php?sessionkey=test',
  });
});

afterEach(async () => {
  if (db) {
    if (createdFundingIds.length > 0) {
      await db.collection('funds').deleteMany({ _id: { $in: [...createdFundingIds] } });
    }
    if (createdUserIds.length > 0) {
      await db.collection('funds').deleteMany({ userId: { $in: [...createdUserIds] } });
      await db.collection('user').deleteMany({ _id: { $in: [...createdUserIds] } });
    }
  }
  createdFundingIds.length = 0;
  createdUserIds.length = 0;
  jwtState.tokens.clear();
});

afterAll(async () => {
  await mongoClient?.close();
  await mongod?.stop();
});

describe('POST /api/v1/funds/give', () => {
  it('creates a pending funding record before gateway initialization and returns the payment URL', async () => {
    const user = await createUser();
    let recordAtInit: Record<string, unknown> | null = null;
    let initPayload: Record<string, unknown> | null = null;

    initializeMock.mockImplementation(async (payload) => {
      initPayload = payload as unknown as Record<string, unknown>;
      recordAtInit = await readFunding(payload.transactionId);
      return {
        gatewayPageUrl: 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php?sessionkey=test',
      };
    });

    const response = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 100 });

    expect(response.status).toBe(201);
    expect(response.body.data.paymentUrl).toMatch(/^https:\/\/sandbox\.sslcommerz\.com\//);
    expect(response.body.data.funding).toMatchObject({
      amount: 100,
      currency: 'BDT',
      status: 'PENDING',
      date: null,
    });
    expect(response.body.data.funding.transactionId).toMatch(/^FUND-/);

    expect(recordAtInit).not.toBeNull();
    expect(recordAtInit?.status).toBe('PENDING');
    expect(recordAtInit?.amountMinor).toBe(10000);
    expect(recordAtInit?.provider).toBe('SSLCOMMERZ');
    expect(recordAtInit?.providerTransactionId).toBeNull();
    expect(recordAtInit?.providerValidationId).toBeNull();

    const stored = await readFunding(response.body.data.funding.transactionId);
    expect(stored?.userId).toEqual(new ObjectId(user.id));
    expect(stored?.userName).toBe(user.name);
    expect(stored?.amountMinor).toBe(10000);

    expect(initPayload).toMatchObject({
      amount: 100,
      currency: 'BDT',
      transactionId: response.body.data.funding.transactionId,
      successUrl: 'http://localhost:3000/dashboard/funding?status=success',
      failUrl: 'http://localhost:3000/dashboard/funding?status=fail',
      cancelUrl: 'http://localhost:3000/dashboard/funding?status=cancel',
      ipnUrl: 'http://localhost:5000/api/v1/funds/sslcommerz/ipn',
    });
    expect((initPayload?.customer as Record<string, unknown>)?.email).toBe(user.email);
    expect((initPayload?.customer as Record<string, unknown>)?.name).toBe(user.name);
    expect((initPayload?.customer as Record<string, unknown>)?.phone).toBe('01700000000');
    expect((initPayload?.customer as Record<string, unknown>)?.postcode).toBe('1000');
  });

  it('accepts an amount with at most two decimal places and stores integer paisa', async () => {
    const user = await createUser();

    const response = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 12.5 });

    expect(response.status).toBe(201);
    expect(response.body.data.funding.amount).toBe(12.5);
    const stored = await readFunding(response.body.data.funding.transactionId);
    expect(stored?.amountMinor).toBe(1250);
  });

  it.each([
    ['zero', { amount: 0 }],
    ['negative', { amount: -10 }],
    ['more than two decimals', { amount: 10.001 }],
    ['above maximum', { amount: 100000.01 }],
    ['string amount', { amount: '100' }],
    ['missing amount', {}],
    ['unknown identity field', { amount: 100, userId: 'someone-else' }],
    ['unknown status field', { amount: 100, status: 'SUCCESS' }],
  ])('rejects invalid funding request: %s', async (_label, body) => {
    const user = await createUser();

    const response = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(initializeMock).not.toHaveBeenCalled();
    expect(await db.collection('funds').countDocuments({ userId: new ObjectId(user.id) })).toBe(0);
  });

  it('rejects unauthenticated and blocked users', async () => {
    const blocked = await createUser('DONOR', 'BLOCKED');

    const unauthenticated = await request(app)
      .post('/api/v1/funds/give')
      .send({ amount: 100 });
    expect(unauthenticated.status).toBe(401);
    expect(unauthenticated.body.error.code).toBe('UNAUTHENTICATED');

    const blockedResponse = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(blocked))
      .send({ amount: 100 });
    expect(blockedResponse.status).toBe(403);
    expect(blockedResponse.body.error.code).toBe('FORBIDDEN');
    expect(initializeMock).not.toHaveBeenCalled();
  });

  it('marks the record failed and returns 503 when gateway initialization fails', async () => {
    const user = await createUser();
    initializeMock.mockRejectedValue(new Error('gateway unavailable'));

    const response = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 250 });

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('SERVICE_UNAVAILABLE');

    const records = await db
      .collection('funds')
      .find({ userId: new ObjectId(user.id) })
      .toArray();
    expect(records).toHaveLength(1);
    expect(records[0]?.status).toBe('FAILED');
    expect(records[0]?.failureReason).toBe('Payment gateway initialization failed');
    expect(records[0]?.amountMinor).toBe(25000);
  });
});

describe('POST /api/v1/funds/verify', () => {
  it('verifies a successful payment with server-side validation and marks it successful', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    validateMock.mockResolvedValue(
      providerVerification({
        transactionId,
        validationId: 'val-123',
        providerTransactionId: 'bank-123',
      }),
    );

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId, valId: 'val-123' });

    expect(response.status).toBe(200);
    expect(response.body.data.funding).toMatchObject({
      transactionId,
      amount: 100,
      currency: 'BDT',
      status: 'SUCCESS',
    });
    expect(response.body.data.funding.date).toEqual(expect.any(String));
    expect(validateMock).toHaveBeenCalledWith('val-123');

    const stored = await readFunding(transactionId);
    expect(stored?.status).toBe('SUCCESS');
    expect(stored?.providerValidationId).toBe('val-123');
    expect(stored?.providerTransactionId).toBe('bank-123');
    expect(stored?.date).toBeInstanceOf(Date);
    expect(stored?.paidAt).toBeInstanceOf(Date);
  });

  it('uses server-side transaction query when valId is not supplied', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    queryMock.mockResolvedValue(
      providerVerification({
        status: 'VALIDATED',
        transactionId,
        validationId: 'val-from-query',
        providerTransactionId: 'bank-query',
      }),
    );

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId });

    expect(response.status).toBe(200);
    expect(response.body.data.funding.status).toBe('SUCCESS');
    expect(queryMock).toHaveBeenCalledWith(transactionId);
  });

  it('marks an invalid provider status as failed', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    validateMock.mockResolvedValue(
      providerVerification({
        status: 'INVALID_TRANSACTION',
        transactionId,
        validationId: null,
        providerTransactionId: null,
      }),
    );

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId, valId: 'val-invalid' });

    expect(response.status).toBe(200);
    expect(response.body.data.funding.status).toBe('FAILED');
    expect((await readFunding(transactionId))?.status).toBe('FAILED');
  });

  it.each([
    ['amount mismatch', { amount: '99.00', currency: 'BDT', transactionId: 'match' }],
    ['currency mismatch', { amount: '100.00', currency: 'USD', transactionId: 'match' }],
    ['currency type mismatch', { amount: '100.00', currency: 'BDT', currencyType: 'USD', transactionId: 'match' }],
    ['transaction mismatch', { amount: '100.00', currency: 'BDT', transactionId: 'OTHER' }],
    ['store mismatch', { amount: '100.00', currency: 'BDT', transactionId: 'match', storeId: 'other-store' }],
  ])('rejects verification mismatch: %s', async (_label, overrides) => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    validateMock.mockResolvedValue(
      providerVerification({
        transactionId,
        validationId: 'val-mismatch',
        providerTransactionId: 'bank-mismatch',
        amount: overrides.amount,
        currency: overrides.currency,
        ...overrides,
        ...(overrides.transactionId === 'match' ? { transactionId } : {}),
        ...(overrides.storeId ? { storeId: overrides.storeId } : {}),
      }),
    );

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId, valId: 'val-mismatch' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
    expect((await readFunding(transactionId))?.status).toBe('PENDING');
  });

  it('returns 503 when provider verification is unavailable and keeps the record pending', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    validateMock.mockRejectedValue(new Error('network down'));

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId, valId: 'val-network' });

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect((await readFunding(transactionId))?.status).toBe('PENDING');
  });

  it('prevents another user from verifying or accessing a transaction', async () => {
    const owner = await createUser();
    const otherUser = await createUser();
    const { transactionId } = await createPendingFunding(owner);

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(otherUser))
      .send({ transactionId, valId: 'val-other' });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(validateMock).not.toHaveBeenCalled();
    expect((await readFunding(transactionId))?.status).toBe('PENDING');
  });

  it('rejects unknown fields and unauthenticated verification requests', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);

    const unknownFields = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId, valId: 'val-1', status: 'SUCCESS' });
    expect(unknownFields.status).toBe(400);
    expect(unknownFields.body.error.code).toBe('VALIDATION_ERROR');

    const unauthenticated = await request(app)
      .post('/api/v1/funds/verify')
      .send({ transactionId });
    expect(unauthenticated.status).toBe(401);
  });
});

describe('POST /api/v1/funds/sslcommerz/ipn', () => {
  it('verifies and processes a successful IPN idempotently without JWT authentication', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    validateMock.mockResolvedValue(
      providerVerification({
        transactionId,
        validationId: 'val-ipn',
        providerTransactionId: 'bank-ipn',
      }),
    );

    const first = await request(app)
      .post('/api/v1/funds/sslcommerz/ipn')
      .type('form')
      .send({ tran_id: transactionId, val_id: 'val-ipn', status: 'VALID', store_id: 'test-store-id' });

    expect(first.status).toBe(200);
    expect(first.body.data).toEqual({ received: true, status: 'SUCCESS' });
    const stored = await readFunding(transactionId);
    expect(stored?.status).toBe('SUCCESS');
    expect(validateMock).toHaveBeenCalledTimes(1);

    const second = await request(app)
      .post('/api/v1/funds/sslcommerz/ipn')
      .type('form')
      .send({ tran_id: transactionId, val_id: 'val-ipn', status: 'VALID' });

    expect(second.status).toBe(200);
    expect(second.body.data).toEqual({ received: true, status: 'SUCCESS' });
    expect(validateMock).toHaveBeenCalledTimes(1);
    expect(await db.collection('funds').countDocuments({ transactionId })).toBe(1);
  });

  it('marks a failed payment as failed and prevents a later success from overwriting it', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    queryMock.mockResolvedValue(
      providerVerification({
        status: 'FAILED',
        transactionId,
        validationId: null,
        providerTransactionId: null,
      }),
    );

    const failed = await request(app)
      .post('/api/v1/funds/sslcommerz/ipn')
      .type('form')
      .send({ tran_id: transactionId, status: 'FAILED' });
    expect(failed.status).toBe(200);
    expect(failed.body.data).toEqual({ received: true, status: 'FAILED' });
    expect((await readFunding(transactionId))?.status).toBe('FAILED');

    validateMock.mockResolvedValue(
      providerVerification({
        transactionId,
        validationId: 'val-late',
        providerTransactionId: 'bank-late',
      }),
    );

    const lateSuccess = await request(app)
      .post('/api/v1/funds/sslcommerz/ipn')
      .type('form')
      .send({ tran_id: transactionId, val_id: 'val-late', status: 'VALID' });

    expect(lateSuccess.status).toBe(200);
    expect(lateSuccess.body.data).toEqual({ received: true, status: 'FAILED' });
    expect((await readFunding(transactionId))?.status).toBe('FAILED');
    expect(validateMock).not.toHaveBeenCalled();
  });

  it('handles canceled payments and keeps canceled status terminal', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    queryMock.mockResolvedValue(
      providerVerification({
        status: 'CANCELLED',
        transactionId,
        validationId: null,
        providerTransactionId: null,
      }),
    );

    const response = await request(app)
      .post('/api/v1/funds/sslcommerz/ipn')
      .type('form')
      .send({ tran_id: transactionId, status: 'CANCELED' });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ received: true, status: 'CANCELED' });
    expect((await readFunding(transactionId))?.status).toBe('CANCELED');

    const verify = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId });
    expect(verify.status).toBe(200);
    expect(verify.body.data.funding.status).toBe('CANCELED');
    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  it('ignores unknown transactions and invalid IPN payloads safely', async () => {
    const unknown = await request(app)
      .post('/api/v1/funds/sslcommerz/ipn')
      .type('form')
      .send({ tran_id: 'FUND-UNKNOWN', status: 'VALID' });
    expect(unknown.status).toBe(200);
    expect(unknown.body.data).toEqual({ received: true, status: null });
    expect(validateMock).not.toHaveBeenCalled();

    const invalid = await request(app)
      .post('/api/v1/funds/sslcommerz/ipn')
      .type('form')
      .send({ status: 'VALID' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/v1/funds', () => {
  it('returns only successful funding records with safe fields, newest first, and pagination', async () => {
    const user = await createUser();
    const otherUser = await createUser();
    const base = new Date('2026-12-01T00:00:00.000Z');

    await insertFundingDocument(user, {
      status: 'PENDING',
      amountMinor: 1100,
      userName: 'Pending User',
    });
    await insertFundingDocument(user, {
      status: 'FAILED',
      amountMinor: 2200,
      userName: 'Failed User',
    });
    await insertFundingDocument(user, {
      status: 'CANCELED',
      amountMinor: 3300,
      userName: 'Canceled User',
    });
    await insertFundingDocument(user, {
      status: 'SUCCESS',
      amountMinor: 10000,
      date: new Date(base.getTime() + 60_000),
      userName: 'Old Successful',
    });
    await insertFundingDocument(otherUser, {
      status: 'SUCCESS',
      amountMinor: 20050,
      date: new Date(base.getTime() + 120_000),
      userName: 'New Successful',
    });
    await insertFundingDocument(user, {
      status: 'SUCCESS',
      amountMinor: 30000,
      date: new Date(base.getTime() + 180_000),
      userName: 'Newest Successful',
    });

    const firstPage = await request(app)
      .get('/api/v1/funds?page=1&pageSize=2')
      .set('Authorization', bearerFor(user));

    expect(firstPage.status).toBe(200);
    expect(firstPage.body.meta).toEqual({ page: 1, pageSize: 2, total: 3 });
    expect(firstPage.body.data).toHaveLength(2);
    expect(firstPage.body.data[0]).toMatchObject({
      userName: 'Newest Successful',
      amount: 300,
    });
    expect(firstPage.body.data[1]).toMatchObject({
      userName: 'New Successful',
      amount: 200.5,
    });
    expect(firstPage.body.data[0].date).toBe(new Date(base.getTime() + 180_000).toISOString());
    expect(Object.keys(firstPage.body.data[0]).sort()).toEqual([
      'amount',
      'date',
      'id',
      'userName',
    ]);

    const secondPage = await request(app)
      .get('/api/v1/funds?page=2&pageSize=2')
      .set('Authorization', bearerFor(user));

    expect(secondPage.status).toBe(200);
    expect(secondPage.body.meta).toEqual({ page: 2, pageSize: 2, total: 3 });
    expect(secondPage.body.data).toEqual([
      {
        id: expect.any(String),
        userName: 'Old Successful',
        amount: 100,
        date: new Date(base.getTime() + 60_000).toISOString(),
      },
    ]);
  });

  it('rejects unauthenticated, blocked, and invalid pagination requests', async () => {
    const user = await createUser();
    const blocked = await createUser('DONOR', 'BLOCKED');

    const unauthenticated = await request(app).get('/api/v1/funds');
    expect(unauthenticated.status).toBe(401);

    const blockedResponse = await request(app)
      .get('/api/v1/funds')
      .set('Authorization', bearerFor(blocked));
    expect(blockedResponse.status).toBe(403);

    const invalidQuery = await request(app)
      .get('/api/v1/funds?page=0')
      .set('Authorization', bearerFor(user));
    expect(invalidQuery.status).toBe(400);
    expect(invalidQuery.body.error.code).toBe('VALIDATION_ERROR');

    const maxPageSize = await request(app)
      .get('/api/v1/funds?pageSize=101')
      .set('Authorization', bearerFor(user));
    expect(maxPageSize.status).toBe(400);
  });
});

describe('GET /api/v1/funds/summary', () => {
  it('returns only SUCCESS funding converted from paisa to BDT', async () => {
    const user = await createUser();
    await insertFundingDocument(user, { status: 'SUCCESS', amountMinor: 10050 });
    await insertFundingDocument(user, { status: 'SUCCESS', amountMinor: 20000 });
    await insertFundingDocument(user, { status: 'PENDING', amountMinor: 99999 });
    await insertFundingDocument(user, { status: 'FAILED', amountMinor: 88888 });
    await insertFundingDocument(user, { status: 'CANCELED', amountMinor: 77777 });

    const response = await request(app)
      .get('/api/v1/funds/summary')
      .set('Authorization', bearerFor(user));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { totalFunding: 300.5 } });
  });

  it('returns zero when no successful funding exists', async () => {
    const user = await createUser();
    await insertFundingDocument(user, { status: 'PENDING', amountMinor: 5000 });
    await insertFundingDocument(user, { status: 'FAILED', amountMinor: 7000 });
    await insertFundingDocument(user, { status: 'CANCELED', amountMinor: 9000 });

    const response = await request(app)
      .get('/api/v1/funds/summary')
      .set('Authorization', bearerFor(user));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { totalFunding: 0 } });
  });

  it.each(['ADMIN', 'DONOR', 'VOLUNTEER'] as const)(
    'allows an ACTIVE %s to read the summary',
    async (role) => {
      const user = await createUser(role, 'ACTIVE');
      await insertFundingDocument(user, { status: 'SUCCESS', amountMinor: 5000 });

      const response = await request(app)
        .get('/api/v1/funds/summary')
        .set('Authorization', bearerFor(user));

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ data: { totalFunding: 50 } });
    },
  );

  it('rejects unauthenticated and blocked users', async () => {
    const blocked = await createUser('DONOR', 'BLOCKED');

    const unauthenticated = await request(app).get('/api/v1/funds/summary');
    expect(unauthenticated.status).toBe(401);

    const blockedResponse = await request(app)
      .get('/api/v1/funds/summary')
      .set('Authorization', bearerFor(blocked));
    expect(blockedResponse.status).toBe(403);
  });
});

describe('funding security hardening', () => {
  it('returns 503 and creates no funding record when payment credentials are not configured', async () => {
    envState.SSLCOMMERZ_STORE_ID = undefined;
    envState.SSLCOMMERZ_STORE_PASS = undefined;
    const user = await createUser();

    const response = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 100 });

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect(response.body.error.message).toMatch(/payment configuration is missing/i);
    expect(initializeMock).not.toHaveBeenCalled();
    expect(await db.collection('funds').countDocuments({ userId: new ObjectId(user.id) })).toBe(0);
  });

  it('returns 503 when verifying a pending payment without payment credentials', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    envState.SSLCOMMERZ_STORE_ID = undefined;
    envState.SSLCOMMERZ_STORE_PASS = undefined;

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId, valId: 'val-1' });

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect(response.body.error.message).toMatch(/payment configuration is missing/i);
    expect(validateMock).not.toHaveBeenCalled();
    expect((await readFunding(transactionId))?.status).toBe('PENDING');
  });

  it('uses sandbox placeholders only when sandbox mode is active', async () => {
    const user = await createUser();
    let payload: Record<string, unknown> | null = null;
    initializeMock.mockImplementation(async (input) => {
      payload = input as unknown as Record<string, unknown>;
      return {
        gatewayPageUrl: 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php?sessionkey=test',
      };
    });

    const response = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 100 });

    expect(response.status).toBe(201);
    expect((payload?.customer as Record<string, unknown>)?.phone).toBe('01700000000');
    expect((payload?.customer as Record<string, unknown>)?.postcode).toBe('1000');
  });

  it('requires validated real phone and postcode in live mode and does not use placeholders', async () => {
    envState.SSLCOMMERZ_STORE_IS_LIVE = true;
    envState.SSLCOMMERZ_IPN_URL = 'https://api.example.com/api/v1/funds/sslcommerz/ipn';
    const user = await createUser();

    const missingContact = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 100 });
    expect(missingContact.status).toBe(400);
    expect(missingContact.body.error.code).toBe('VALIDATION_ERROR');
    expect(initializeMock).not.toHaveBeenCalled();

    const invalidContact = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 100, phone: '12345', postcode: '12' });
    expect(invalidContact.status).toBe(400);
    expect(invalidContact.body.error.code).toBe('VALIDATION_ERROR');
    expect(initializeMock).not.toHaveBeenCalled();

    let payload: Record<string, unknown> | null = null;
    initializeMock.mockImplementation(async (input) => {
      payload = input as unknown as Record<string, unknown>;
      return {
        gatewayPageUrl: 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php?sessionkey=test',
      };
    });

    const validContact = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 100, phone: '01712345678', postcode: '1207' });

    expect(validContact.status).toBe(201);
    expect((payload?.customer as Record<string, unknown>)?.phone).toBe('01712345678');
    expect((payload?.customer as Record<string, unknown>)?.postcode).toBe('1207');
    expect(await db.collection('funds').countDocuments({ userId: new ObjectId(user.id) })).toBe(1);
  });

  it('requires a public HTTPS IPN URL in production mode', async () => {
    envState.NODE_ENV = 'production';
    const user = await createUser();

    const httpResponse = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 100 });
    expect(httpResponse.status).toBe(503);
    expect(httpResponse.body.error.message).toMatch(/SSLCOMMERZ_IPN_URL must be a publicly reachable HTTPS URL/);
    expect(initializeMock).not.toHaveBeenCalled();

    envState.SSLCOMMERZ_IPN_URL = 'https://localhost:5000/api/v1/funds/sslcommerz/ipn';
    const localhostResponse = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 100 });
    expect(localhostResponse.status).toBe(503);

    envState.SSLCOMMERZ_IPN_URL = 'https://api.example.com/api/v1/funds/sslcommerz/ipn';
    const httpsResponse = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 100 });
    expect(httpsResponse.status).toBe(201);
  });

  it('requires a public HTTPS IPN URL in live mode and rejects localhost', async () => {
    envState.SSLCOMMERZ_STORE_IS_LIVE = true;
    envState.SSLCOMMERZ_IPN_URL = 'http://api.example.com/api/v1/funds/sslcommerz/ipn';
    const user = await createUser();

    const response = await request(app)
      .post('/api/v1/funds/give')
      .set('Authorization', bearerFor(user))
      .send({ amount: 100, phone: '01712345678', postcode: '1207' });

    expect(response.status).toBe(503);
    expect(response.body.error.message).toMatch(/SSLCOMMERZ_IPN_URL must be a publicly reachable HTTPS URL/);
  });

  it('does not log gateway URLs or credentials when initialization fails', async () => {
    const user = await createUser();
    const secret = 'super-secret-store-pass';
    const errorSpy = vi.spyOn(logger, 'error').mockImplementation((() => undefined) as never);
    initializeMock.mockRejectedValue(
      new Error(`request failed https://sandbox.sslcommerz.com?store_passwd=${secret}`),
    );

    try {
      const response = await request(app)
        .post('/api/v1/funds/give')
        .set('Authorization', bearerFor(user))
        .send({ amount: 100 });
      expect(response.status).toBe(503);

      const logged = JSON.stringify(errorSpy.mock.calls);
      expect(logged).not.toContain(secret);
      expect(logged).not.toContain('store_passwd');
      expect(logged).not.toContain('sandbox.sslcommerz.com');
    } finally {
      errorSpy.mockRestore();
    }
  });

  it.each([
    ['UNATTEMPTED', 'PENDING'],
    ['PENDING', 'PENDING'],
    ['UNKNOWN_FUTURE_STATUS', 'PENDING'],
    ['EXPIRED', 'FAILED'],
    ['FAILED', 'FAILED'],
    ['CANCELLED', 'CANCELED'],
  ])('maps provider status %s to %s without treating unknown statuses as success', async (providerStatus, expectedStatus) => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    validateMock.mockResolvedValue(
      providerVerification({
        status: providerStatus,
        transactionId,
        validationId: 'val-status',
      }),
    );

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId, valId: 'val-status' });

    expect(response.status).toBe(200);
    expect(response.body.data.funding.status).toBe(expectedStatus);
    expect((await readFunding(transactionId))?.status).toBe(expectedStatus);
  });

  it('marks a verified payment successful only for risk level 0', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    validateMock.mockResolvedValue(
      providerVerification({
        transactionId,
        validationId: 'val-risk-0',
        riskLevel: '0',
      }),
    );

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId, valId: 'val-risk-0' });

    expect(response.status).toBe(200);
    expect(response.body.data.funding.status).toBe('SUCCESS');
    expect((await readFunding(transactionId))?.status).toBe('SUCCESS');
  });

  it('keeps a risk level 1 payment pending and out of public funding history', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    validateMock.mockResolvedValue(
      providerVerification({
        transactionId,
        validationId: 'val-risk-1',
        riskLevel: '1',
      }),
    );

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId, valId: 'val-risk-1' });

    expect(response.status).toBe(200);
    expect(response.body.data.funding.status).toBe('PENDING');
    expect((await readFunding(transactionId))?.status).toBe('PENDING');

    const history = await request(app)
      .get('/api/v1/funds')
      .set('Authorization', bearerFor(user));
    expect(history.status).toBe(200);
    expect(history.body.data).toEqual([]);
  });

  it('fails closed for unknown risk levels and never marks success', async () => {
    const user = await createUser();
    const { transactionId } = await createPendingFunding(user);
    validateMock.mockResolvedValue(
      providerVerification({
        transactionId,
        validationId: 'val-risk-unknown',
        riskLevel: '9',
      }),
    );

    const response = await request(app)
      .post('/api/v1/funds/verify')
      .set('Authorization', bearerFor(user))
      .send({ transactionId, valId: 'val-risk-unknown' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
    expect((await readFunding(transactionId))?.status).toBe('PENDING');
  });
});

describe('funds indexes', () => {
  it('creates the required funds indexes idempotently and keeps legacy documents without provider identifiers', async () => {
    const { ensureIndexes } = await import('../src/config/indexes.js');
    const legacyId = new ObjectId();
    await db.collection('funds').insertOne({
      _id: legacyId,
      userId: new ObjectId(),
      userName: 'Legacy Donor',
      amountMinor: 5000,
      currency: 'BDT',
      status: 'SUCCESS',
      provider: 'SSLCOMMERZ',
      date: new Date(),
      paidAt: new Date(),
      failureReason: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    createdFundingIds.push(legacyId);

    await ensureIndexes();
    await ensureIndexes();

    const indexes = await db.collection('funds').indexes();
    const names = indexes.map((index) => index.name);

    expect(names).toEqual(
      expect.arrayContaining([
        'date_-1',
        'status_1_date_-1',
        'transactionId_1',
        'providerTransactionId_1',
        'providerValidationId_1',
      ]),
    );

    const uniqueTransactionIndex = indexes.find((index) => index.name === 'transactionId_1');
    expect(uniqueTransactionIndex?.unique).toBe(true);
    expect(await db.collection('funds').findOne({ _id: legacyId })).not.toBeNull();
  });
});
