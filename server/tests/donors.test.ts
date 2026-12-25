import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient, ObjectId, type Db } from 'mongodb';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const mongoState = vi.hoisted(() => ({
  db: null as unknown as Db,
  client: null as unknown as MongoClient,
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
  verifyAccessToken: async () => {
    throw new Error('JWT verification is not used by public donor search');
  },
}));

type Role = 'ADMIN' | 'DONOR' | 'VOLUNTEER';
type AccountStatus = 'ACTIVE' | 'BLOCKED';

interface SeedUserOptions {
  name: string;
  email: string;
  role?: Role;
  status?: AccountStatus;
  bloodGroup: string;
  district: string;
  upazila: string;
  image?: string | null;
  createdAt: Date;
}

interface SeededDonor {
  id: string;
  email: string;
}

let mongod: MongoMemoryServer;
let mongoClient: MongoClient;
let db: Db;
let app: Express;

const createdUserIds: ObjectId[] = [];
let alice: SeededDonor;
let bob: SeededDonor;
let cara: SeededDonor;
let blockedDonor: SeededDonor;
let adminUser: SeededDonor;
let volunteerUser: SeededDonor;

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

async function seedUser(options: SeedUserOptions): Promise<SeededDonor> {
  const _id = new ObjectId();
  const now = new Date();

  await db.collection('user').insertOne({
    _id,
    name: options.name,
    email: options.email,
    image: options.image ?? null,
    role: options.role ?? 'DONOR',
    status: options.status ?? 'ACTIVE',
    bloodGroup: options.bloodGroup,
    district: options.district,
    upazila: options.upazila,
    emailVerified: false,
    createdAt: options.createdAt,
    updatedAt: now,
  });
  createdUserIds.push(_id);

  return { id: _id.toHexString(), email: options.email };
}

async function seedDefaultUsers(): Promise<void> {
  alice = await seedUser({
    name: 'Alice Donor',
    email: 'alice@example.com',
    bloodGroup: 'O+',
    district: 'Dhaka',
    upazila: 'Savar',
    image: 'https://example.com/alice.png',
    createdAt: new Date('2026-01-03T00:00:00.000Z'),
  });
  bob = await seedUser({
    name: 'Bob Donor',
    email: 'bob@example.com',
    bloodGroup: 'A+',
    district: 'Dhaka',
    upazila: 'Dhamrai',
    createdAt: new Date('2026-01-02T00:00:00.000Z'),
  });
  cara = await seedUser({
    name: 'Cara Donor',
    email: 'cara@example.com',
    bloodGroup: 'O+',
    district: 'Cumilla',
    upazila: 'Debidwar',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  });
  blockedDonor = await seedUser({
    name: 'Blocked Donor',
    email: 'blocked@example.com',
    status: 'BLOCKED',
    bloodGroup: 'O+',
    district: 'Dhaka',
    upazila: 'Savar',
    createdAt: new Date('2026-01-04T00:00:00.000Z'),
  });
  adminUser = await seedUser({
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'ADMIN',
    bloodGroup: 'O+',
    district: 'Dhaka',
    upazila: 'Savar',
    createdAt: new Date('2026-01-05T00:00:00.000Z'),
  });
  volunteerUser = await seedUser({
    name: 'Volunteer User',
    email: 'volunteer@example.com',
    role: 'VOLUNTEER',
    bloodGroup: 'O+',
    district: 'Dhaka',
    upazila: 'Savar',
    createdAt: new Date('2026-01-06T00:00:00.000Z'),
  });
}

beforeAll(async () => {
  ensureWindowsMongoRuntimeOnPath();
  mongod = await MongoMemoryServer.create();
  mongoClient = new MongoClient(mongod.getUri());
  await mongoClient.connect();
  db = mongoClient.db('blood-donation-test');
  mongoState.client = mongoClient;
  mongoState.db = db;

  const appModule = await import('../src/app.js');
  app = appModule.default;
}, 300000);

beforeEach(async () => {
  await seedDefaultUsers();
});

afterEach(async () => {
  if (db) {
    if (createdUserIds.length > 0) {
      await db.collection('user').deleteMany({ _id: { $in: [...createdUserIds] } });
    }
  }
  createdUserIds.length = 0;
});

afterAll(async () => {
  await mongoClient?.close();
  await mongod?.stop();
});

describe('GET /api/v1/donors/search', () => {
  it('searches publicly with all three filters and returns safe donor fields', async () => {
    const response = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'O+', district: 'Dhaka', upazila: 'Savar' });

    expect(response.status).toBe(200);
    expect(response.body.meta).toEqual({ page: 1, pageSize: 20, total: 1 });
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toEqual({
      id: alice.id,
      name: 'Alice Donor',
      avatar: 'https://example.com/alice.png',
      bloodGroup: 'O+',
      district: 'Dhaka',
      upazila: 'Savar',
    });
    expect(Object.keys(response.body.data[0]).sort()).toEqual([
      'avatar',
      'bloodGroup',
      'district',
      'id',
      'name',
      'upazila',
    ]);
    const serialized = JSON.stringify(response.body);
    expect(serialized).not.toContain('alice@example.com');
    expect(serialized).not.toContain('"role"');
    expect(serialized).not.toContain('"status"');
  });

  it('supports blood-group-only search', async () => {
    const response = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'O+' });

    expect(response.status).toBe(200);
    expect(response.body.meta.total).toBe(2);
    expect(response.body.data.map((donor: { id: string }) => donor.id)).toEqual([
      alice.id,
      cara.id,
    ]);
  });

  it('supports district-only search', async () => {
    const response = await request(app)
      .get('/api/v1/donors/search')
      .query({ district: 'Dhaka' });

    expect(response.status).toBe(200);
    expect(response.body.meta.total).toBe(2);
    expect(response.body.data.map((donor: { id: string }) => donor.id)).toEqual([
      alice.id,
      bob.id,
    ]);
  });

  it('combines filters using AND semantics', async () => {
    const response = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'O+', district: 'Dhaka' });

    expect(response.status).toBe(200);
    expect(response.body.meta.total).toBe(1);
    expect(response.body.data[0].id).toBe(alice.id);

    const upazilaResponse = await request(app)
      .get('/api/v1/donors/search')
      .query({ district: 'Dhaka', upazila: 'Dhamrai' });

    expect(upazilaResponse.status).toBe(200);
    expect(upazilaResponse.body.meta.total).toBe(1);
    expect(upazilaResponse.body.data[0].id).toBe(bob.id);
  });

  it('matches canonical district/upazila names for case-insensitive input', async () => {
    const response = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'O+', district: '  dhaka ', upazila: ' savar ' });

    expect(response.status).toBe(200);
    expect(response.body.meta.total).toBe(1);
    expect(response.body.data[0].id).toBe(alice.id);
    expect(response.body.data[0].district).toBe('Dhaka');
    expect(response.body.data[0].upazila).toBe('Savar');
  });

  it('excludes BLOCKED donors, ADMIN accounts, and VOLUNTEER accounts', async () => {
    const response = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'O+', district: 'Dhaka', upazila: 'Savar' });

    expect(response.status).toBe(200);
    const ids = response.body.data.map((donor: { id: string }) => donor.id);
    expect(ids).toEqual([alice.id]);
    expect(ids).not.toContain(blockedDonor.id);
    expect(ids).not.toContain(adminUser.id);
    expect(ids).not.toContain(volunteerUser.id);

    const allOPlus = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'O+' });
    const allOPlusIds = allOPlus.body.data.map((donor: { id: string }) => donor.id);
    expect(allOPlusIds).not.toContain(blockedDonor.id);
    expect(allOPlusIds).not.toContain(adminUser.id);
    expect(allOPlusIds).not.toContain(volunteerUser.id);
    expect(allOPlusIds).toEqual(expect.arrayContaining([alice.id, cara.id]));
  });

  it('returns 200 with an empty array for no matching donors', async () => {
    const response = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'AB-', district: 'Dhaka', upazila: 'Savar' });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.meta).toEqual({ page: 1, pageSize: 20, total: 0 });
  });

  it('applies pagination defaults, limits, total count, and deterministic ordering', async () => {
    const firstPage = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'O+', page: 1, pageSize: 1 });

    expect(firstPage.status).toBe(200);
    expect(firstPage.body.meta).toEqual({ page: 1, pageSize: 1, total: 2 });
    expect(firstPage.body.data).toHaveLength(1);
    expect(firstPage.body.data[0].id).toBe(alice.id);

    const secondPage = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'O+', page: 2, pageSize: 1 });

    expect(secondPage.status).toBe(200);
    expect(secondPage.body.meta).toEqual({ page: 2, pageSize: 1, total: 2 });
    expect(secondPage.body.data[0].id).toBe(cara.id);

    const tooLarge = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'O+', pageSize: 101 });
    expect(tooLarge.status).toBe(400);
    expect(tooLarge.body.error.code).toBe('VALIDATION_ERROR');

    const invalidPage = await request(app)
      .get('/api/v1/donors/search')
      .query({ bloodGroup: 'O+', page: 0 });
    expect(invalidPage.status).toBe(400);
    expect(invalidPage.body.error.code).toBe('VALIDATION_ERROR');
  });

  it.each([
    ['invalid blood group', { bloodGroup: 'Z+' }],
    ['invalid district', { district: 'Atlantis' }],
    ['invalid district/upazila pair', { district: 'Dhaka', upazila: 'Dhanmondi' }],
    ['upazila without district', { upazila: 'Savar' }],
    ['empty filter set', {}],
    ['unknown query parameter', { bloodGroup: 'O+', email: 'alice@example.com' }],
  ])('rejects invalid query: %s', async (_label, query) => {
    const response = await request(app)
      .get('/api/v1/donors/search')
      .query(query);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
