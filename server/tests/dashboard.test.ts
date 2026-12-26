import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient, ObjectId, type Db } from 'mongodb';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const mongoState = vi.hoisted(() => ({
  db: null as unknown as Db,
  client: null as unknown as MongoClient,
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
  env: {
    NODE_ENV: 'test',
    PORT: 0,
    LOG_LEVEL: 'silent',
    CLIENT_ORIGIN: 'http://localhost:3000',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-1234',
    BETTER_AUTH_URL: 'http://localhost:5000',
    SSLCOMMERZ_STORE_ID: 'test-store-id',
    SSLCOMMERZ_STORE_PASS: 'test-store-pass',
    SSLCOMMERZ_STORE_IS_LIVE: false,
    SSLCOMMERZ_IPN_URL: 'http://localhost:5000/api/v1/funds/sslcommerz/ipn',
    FUNDING_CURRENCY: 'BDT',
    FUNDING_MIN_AMOUNT: 1,
    FUNDING_MAX_AMOUNT: 100000,
    DB_USER: 'test-user',
    DB_PASSWORD: 'test-password',
    MONGODB_DB_NAME: 'blood-donation-test',
  },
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

type Role = 'ADMIN' | 'DONOR' | 'VOLUNTEER';
type AccountStatus = 'ACTIVE' | 'BLOCKED';

interface TestUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: AccountStatus;
}

let mongod: MongoMemoryServer;
let mongoClient: MongoClient;
let db: Db;
let app: Express;

const createdUserIds: ObjectId[] = [];
const createdFundingIds: ObjectId[] = [];
const createdRequestIds: ObjectId[] = [];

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
  const name = `Dashboard User ${_id.toHexString().slice(-4)}`;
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

  return { id: _id.toHexString(), name, email, role, status };
}

function bearerFor(user: TestUser): string {
  const token = `test-token-${randomUUID()}`;
  jwtState.tokens.set(token, user.id);
  return `Bearer ${token}`;
}

async function insertFunding(status: string, amountMinor: number): Promise<ObjectId> {
  const _id = new ObjectId();
  const now = new Date();
  const transactionId = `FUND-${_id.toHexString()}`;

  await db.collection('funds').insertOne({
    _id,
    userId: new ObjectId(),
    userName: 'Dashboard Donor',
    amountMinor,
    currency: 'BDT',
    status,
    provider: 'SSLCOMMERZ',
    transactionId,
    providerTransactionId: status === 'SUCCESS' ? `BANK-${_id.toHexString()}` : null,
    providerValidationId: status === 'SUCCESS' ? `VAL-${_id.toHexString()}` : null,
    date: status === 'SUCCESS' ? now : null,
    paidAt: status === 'SUCCESS' ? now : null,
    failureReason: status === 'FAILED' || status === 'CANCELED' ? 'Seed status' : null,
    createdAt: now,
    updatedAt: now,
  });
  createdFundingIds.push(_id);
  return _id;
}

async function insertDonationRequest(status: string): Promise<ObjectId> {
  const _id = new ObjectId();
  const now = new Date();

  await db.collection('donationRequests').insertOne({
    _id,
    requesterId: new ObjectId(),
    requesterName: 'Dashboard Requester',
    requesterEmail: 'requester@example.com',
    recipientName: 'Recipient',
    recipientDistrict: 'Dhaka',
    recipientUpazila: 'Savar',
    hospitalName: 'Hospital',
    fullAddress: '123 Road',
    bloodGroup: 'O+',
    donationDate: '2026-12-31',
    donationTime: '10:00',
    requestMessage: 'Need blood',
    status,
    donatedByUserId: null,
    donatedByName: null,
    donatedByEmail: null,
    donatedAt: null,
    createdAt: now,
    updatedAt: now,
  });
  createdRequestIds.push(_id);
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

afterEach(async () => {
  vi.restoreAllMocks();
  if (db) {
    if (createdFundingIds.length > 0) {
      await db.collection('funds').deleteMany({ _id: { $in: [...createdFundingIds] } });
    }
    if (createdRequestIds.length > 0) {
      await db
        .collection('donationRequests')
        .deleteMany({ _id: { $in: [...createdRequestIds] } });
    }
    if (createdUserIds.length > 0) {
      await db.collection('user').deleteMany({ _id: { $in: [...createdUserIds] } });
    }
  }
  createdFundingIds.length = 0;
  createdRequestIds.length = 0;
  createdUserIds.length = 0;
  jwtState.tokens.clear();
});

afterAll(async () => {
  await mongoClient?.close();
  await mongod?.stop();
});

describe('GET /api/v1/dashboard/stats', () => {
  it('allows an ACTIVE ADMIN and returns all dashboard statistics', async () => {
    const admin = await createUser('ADMIN', 'ACTIVE');
    await createUser('VOLUNTEER', 'ACTIVE');
    await createUser('DONOR', 'ACTIVE');
    await createUser('DONOR', 'ACTIVE');
    await createUser('DONOR', 'BLOCKED');
    await createUser('VOLUNTEER', 'BLOCKED');

    await insertFunding('SUCCESS', 1250050);
    await insertFunding('PENDING', 1000);
    await insertFunding('FAILED', 2000);
    await insertFunding('CANCELED', 3000);
    await insertDonationRequest('pending');
    await insertDonationRequest('inprogress');
    await insertDonationRequest('done');
    await insertDonationRequest('canceled');

    const response = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        totalDonors: 3,
        totalFunding: 12500.5,
        totalBloodDonationRequests: 4,
      },
    });
  });

  it('allows an ACTIVE VOLUNTEER and returns the same statistics', async () => {
    const volunteer = await createUser('VOLUNTEER', 'ACTIVE');
    await createUser('DONOR', 'ACTIVE');
    await insertFunding('SUCCESS', 5000);
    await insertDonationRequest('pending');

    const response = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', bearerFor(volunteer));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        totalDonors: 1,
        totalFunding: 50,
        totalBloodDonationRequests: 1,
      },
    });
  });

  it('rejects a DONOR with 403', async () => {
    const donor = await createUser('DONOR', 'ACTIVE');

    const response = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', bearerFor(donor));

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it.each([
    ['BLOCKED ADMIN', 'ADMIN', 'BLOCKED'],
    ['BLOCKED VOLUNTEER', 'VOLUNTEER', 'BLOCKED'],
  ] as const)('rejects a %s with 403', async (_label, role, status) => {
    const user = await createUser(role, status);

    const response = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', bearerFor(user));

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects unauthenticated and invalid JWT requests with 401', async () => {
    const unauthenticated = await request(app).get('/api/v1/dashboard/stats');
    expect(unauthenticated.status).toBe(401);
    expect(unauthenticated.body.error.code).toBe('UNAUTHENTICATED');

    const invalid = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', 'Bearer invalid-token');
    expect(invalid.status).toBe(401);
    expect(invalid.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('counts ACTIVE and BLOCKED DONOR users while excluding ADMIN and VOLUNTEER users', async () => {
    const admin = await createUser('ADMIN', 'ACTIVE');
    await createUser('ADMIN', 'ACTIVE');
    await createUser('VOLUNTEER', 'ACTIVE');
    await createUser('VOLUNTEER', 'BLOCKED');
    await createUser('DONOR', 'ACTIVE');
    await createUser('DONOR', 'ACTIVE');
    await createUser('DONOR', 'BLOCKED');

    const response = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(200);
    expect(response.body.data.totalDonors).toBe(3);
    expect(response.body.data.totalFunding).toBe(0);
    expect(response.body.data.totalBloodDonationRequests).toBe(0);
  });

  it('returns zero total donors when no DONOR users exist', async () => {
    const admin = await createUser('ADMIN', 'ACTIVE');
    await createUser('VOLUNTEER', 'ACTIVE');

    const response = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(200);
    expect(response.body.data.totalDonors).toBe(0);
  });

  it('sums only SUCCESS funding and converts integer paisa to BDT', async () => {
    const admin = await createUser('ADMIN', 'ACTIVE');
    await insertFunding('SUCCESS', 10050);
    await insertFunding('SUCCESS', 20000);
    await insertFunding('PENDING', 99999);
    await insertFunding('FAILED', 88888);
    await insertFunding('CANCELED', 77777);

    const response = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(200);
    expect(response.body.data.totalFunding).toBe(300.5);
  });

  it('counts every donation request status regardless of status', async () => {
    const admin = await createUser('ADMIN', 'ACTIVE');
    await insertDonationRequest('pending');
    await insertDonationRequest('inprogress');
    await insertDonationRequest('done');
    await insertDonationRequest('canceled');

    const response = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(200);
    expect(response.body.data.totalBloodDonationRequests).toBe(4);
  });

  it('returns zero for every statistic when collections are empty', async () => {
    const admin = await createUser('ADMIN', 'ACTIVE');

    const response = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        totalDonors: 0,
        totalFunding: 0,
        totalBloodDonationRequests: 0,
      },
    });
  });

  it('handles aggregation errors without exposing database details', async () => {
    const admin = await createUser('ADMIN', 'ACTIVE');
    const originalCollection = db.collection.bind(db);
    vi.spyOn(db, 'collection').mockImplementation(((name: string, ...args: unknown[]) => {
      if (name === 'funds') {
        throw new Error('sensitive database error detail');
      }
      return originalCollection(name as never, ...args as never);
    }) as never);

    const response = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
    const serialized = JSON.stringify(response.body);
    expect(serialized).not.toContain('sensitive database error detail');
    expect(serialized).not.toContain('MongoServerError');
  });
});
