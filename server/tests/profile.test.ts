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

interface CreateUserOptions {
  role?: Role;
  status?: AccountStatus;
  name?: string;
  email?: string;
  image?: string | null;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  extraFields?: Record<string, unknown>;
}

let mongod: MongoMemoryServer;
let mongoClient: MongoClient;
let db: Db;
let app: Express;

const createdUserIds: ObjectId[] = [];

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

async function createUser(options: CreateUserOptions = {}): Promise<TestUser> {
  const _id = new ObjectId();
  const role = options.role ?? 'DONOR';
  const status = options.status ?? 'ACTIVE';
  const name = options.name ?? `${role} User ${_id.toHexString().slice(-4)}`;
  const email = options.email ?? `${_id.toHexString()}@example.com`;
  const now = new Date();

  const doc: Record<string, unknown> = {
    _id,
    name,
    email,
    image: options.image === undefined ? null : options.image,
    role,
    status,
    emailVerified: false,
    createdAt: now,
    updatedAt: now,
    bloodGroup: options.bloodGroup ?? 'O+',
    district: options.district ?? 'Dhaka',
    upazila: options.upazila ?? 'Savar',
    ...options.extraFields,
  };

  await db.collection('user').insertOne(doc);
  createdUserIds.push(_id);

  return { id: _id.toHexString(), name, email, role, status };
}

function bearerFor(user: TestUser): string {
  const token = `test-token-${randomUUID()}`;
  jwtState.tokens.set(token, user.id);
  return `Bearer ${token}`;
}

async function readUser(id: string): Promise<Record<string, unknown> | null> {
  return db.collection('user').findOne({ _id: new ObjectId(id) });
}

function expectErrorCode(body: unknown, code: string): void {
  expect((body as { error?: { code?: string } }).error?.code).toBe(code);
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
  if (db && createdUserIds.length > 0) {
    await db.collection('user').deleteMany({ _id: { $in: [...createdUserIds] } });
  }
  createdUserIds.length = 0;
  jwtState.tokens.clear();
});

afterAll(async () => {
  await mongoClient?.close();
  await mongod?.stop();
});

describe('Profile API', () => {
  it('returns safe profile data for ADMIN, DONOR, and VOLUNTEER users', async () => {
    for (const role of ['ADMIN', 'DONOR', 'VOLUNTEER'] as const) {
      const user = await createUser({
        role,
        image: 'https://i.ibb.co/example/avatar.png',
        extraFields: {
          password: 'hashed-password',
          sessionToken: 'secret-session',
        },
      });

      const response = await request(app)
        .get('/api/v1/me')
        .set('Authorization', bearerFor(user));

      expect(response.status).toBe(200);
      expect(response.body.data.user).toEqual({
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: 'https://i.ibb.co/example/avatar.png',
        bloodGroup: 'O+',
        district: 'Dhaka',
        upazila: 'Savar',
        role,
        status: 'ACTIVE',
      });
      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toContain('hashed-password');
      expect(serialized).not.toContain('secret-session');
    }
  });

  it('requires authentication and rejects blocked users', async () => {
    const blocked = await createUser({ status: 'BLOCKED' });

    const unauthenticatedGet = await request(app).get('/api/v1/me');
    expect(unauthenticatedGet.status).toBe(401);
    expectErrorCode(unauthenticatedGet.body, 'UNAUTHENTICATED');

    const unauthenticatedPut = await request(app)
      .put('/api/v1/me/profile')
      .send({ name: 'New Name' });
    expect(unauthenticatedPut.status).toBe(401);
    expectErrorCode(unauthenticatedPut.body, 'UNAUTHENTICATED');

    const blockedGet = await request(app)
      .get('/api/v1/me')
      .set('Authorization', bearerFor(blocked));
    expect(blockedGet.status).toBe(403);
    expectErrorCode(blockedGet.body, 'FORBIDDEN');

    const blockedPut = await request(app)
      .put('/api/v1/me/profile')
      .set('Authorization', bearerFor(blocked))
      .send({ name: 'Blocked Update' });
    expect(blockedPut.status).toBe(403);
    expectErrorCode(blockedPut.body, 'FORBIDDEN');
  });

  it('updates permitted fields and persists them for all roles', async () => {
    for (const role of ['ADMIN', 'DONOR', 'VOLUNTEER'] as const) {
      const user = await createUser({ role });
      const original = await readUser(user.id);

      const response = await request(app)
        .put('/api/v1/me/profile')
        .set('Authorization', bearerFor(user))
        .send({
          name: 'Updated Name',
          avatar: 'https://i.ibb.co/example/new-avatar.png',
          bloodGroup: 'AB-',
          district: 'Dhaka',
          upazila: 'Dhamrai',
        });

      expect(response.status).toBe(200);
      expect(response.body.data.user).toEqual({
        id: user.id,
        name: 'Updated Name',
        email: user.email,
        avatar: 'https://i.ibb.co/example/new-avatar.png',
        bloodGroup: 'AB-',
        district: 'Dhaka',
        upazila: 'Dhamrai',
        role,
        status: 'ACTIVE',
      });

      const saved = await readUser(user.id);
      expect(saved).toMatchObject({
        name: 'Updated Name',
        email: original?.email,
        image: 'https://i.ibb.co/example/new-avatar.png',
        bloodGroup: 'AB-',
        district: 'Dhaka',
        upazila: 'Dhamrai',
        role,
        status: 'ACTIVE',
      });
    }
  });

  it('keeps email immutable and rejects protected fields', async () => {
    const user = await createUser({ role: 'DONOR', email: 'original@example.com' });
    const other = await createUser({ role: 'ADMIN' });

    const attempts = [
      { email: 'changed@example.com', name: 'Should Not Apply' },
      { role: 'ADMIN' },
      { status: 'BLOCKED' },
      { id: other.id },
      { email: 'changed@example.com' },
    ];

    for (const body of attempts) {
      const response = await request(app)
        .put('/api/v1/me/profile')
        .set('Authorization', bearerFor(user))
        .send(body);
      expect(response.status).toBe(400);
      expectErrorCode(response.body, 'VALIDATION_ERROR');
    }

    const saved = await readUser(user.id);
    expect(saved).toMatchObject({
      name: user.name,
      email: 'original@example.com',
      role: 'DONOR',
      status: 'ACTIVE',
    });
  });

  it('validates district and upazila consistency', async () => {
    const user = await createUser({ district: 'Dhaka', upazila: 'Savar' });

    const invalidDistrict = await request(app)
      .put('/api/v1/me/profile')
      .set('Authorization', bearerFor(user))
      .send({ district: 'Not A District', upazila: 'Savar' });
    expect(invalidDistrict.status).toBe(400);
    expectErrorCode(invalidDistrict.body, 'VALIDATION_ERROR');

    const mismatchedPair = await request(app)
      .put('/api/v1/me/profile')
      .set('Authorization', bearerFor(user))
      .send({ district: 'Dhaka', upazila: 'Not An Upazila' });
    expect(mismatchedPair.status).toBe(400);
    expectErrorCode(mismatchedPair.body, 'VALIDATION_ERROR');

    const validUpazilaOnly = await request(app)
      .put('/api/v1/me/profile')
      .set('Authorization', bearerFor(user))
      .send({ upazila: 'Dhamrai' });
    expect(validUpazilaOnly.status).toBe(200);
    expect(validUpazilaOnly.body.data.user).toMatchObject({
      district: 'Dhaka',
      upazila: 'Dhamrai',
    });

    const invalidUpazilaForCurrentDistrict = await request(app)
      .put('/api/v1/me/profile')
      .set('Authorization', bearerFor(user))
      .send({ upazila: 'Not An Upazila' });
    expect(invalidUpazilaForCurrentDistrict.status).toBe(400);
    expectErrorCode(invalidUpazilaForCurrentDistrict.body, 'VALIDATION_ERROR');
  });

  it('validates name, blood group, avatar, and non-empty payloads', async () => {
    const user = await createUser();

    const invalidPayloads = [
      {},
      { name: '' },
      { name: 'a'.repeat(101) },
      { bloodGroup: 'ZZ' },
      { avatar: 'not-a-url' },
    ];

    for (const body of invalidPayloads) {
      const response = await request(app)
        .put('/api/v1/me/profile')
        .set('Authorization', bearerFor(user))
        .send(body);
      expect(response.status).toBe(400);
      expectErrorCode(response.body, 'VALIDATION_ERROR');
    }

    const unchanged = await readUser(user.id);
    expect(unchanged).toMatchObject({
      name: user.name,
      bloodGroup: 'O+',
      image: null,
    });
  });

  it('updates only the authenticated user and never exposes another user', async () => {
    const user = await createUser({ name: 'First User', email: 'first@example.com' });
    const other = await createUser({ name: 'Other User', email: 'other@example.com' });

    const response = await request(app)
      .put('/api/v1/me/profile')
      .set('Authorization', bearerFor(user))
      .send({ name: 'First Updated', id: other.id, email: 'other@example.com' });

    expect(response.status).toBe(400);
    expectErrorCode(response.body, 'VALIDATION_ERROR');

    const first = await readUser(user.id);
    const second = await readUser(other.id);
    expect(first?.name).toBe('First User');
    expect(first?.email).toBe('first@example.com');
    expect(second?.name).toBe('Other User');
    expect(second?.email).toBe('other@example.com');
  });
});
