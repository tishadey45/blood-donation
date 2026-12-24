import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { Express } from 'express';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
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
  createdAt?: Date;
  omitProfileFields?: boolean;
  extraFields?: Record<string, unknown>;
}

let mongod: MongoMemoryReplSet;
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
  const now = options.createdAt ?? new Date();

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
    ...(options.omitProfileFields
      ? {}
      : { bloodGroup: 'O+', district: 'Dhaka', upazila: 'Dhanmondi' }),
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

async function countActiveAdmins(): Promise<number> {
  return db.collection('user').countDocuments({ role: 'ADMIN', status: 'ACTIVE' });
}

async function readGuardVersion(): Promise<number> {
  const doc = await db.collection('coordinationLocks').findOne({
    _id: 'admin-user-management-guard',
  });
  return (doc?.version as number | undefined) ?? 0;
}

function expectErrorCode(body: unknown, code: string): void {
  expect((body as { error?: { code?: string } }).error?.code).toBe(code);
}

beforeAll(async () => {
  ensureWindowsMongoRuntimeOnPath();
  mongod = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  await mongod.waitUntilRunning();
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
  if (db) {
    if (createdUserIds.length > 0) {
      await db.collection('user').deleteMany({ _id: { $in: [...createdUserIds] } });
    }
  }
  createdUserIds.length = 0;
  jwtState.tokens.clear();
});

afterAll(async () => {
  await mongoClient?.close();
  await mongod?.stop();
});

describe('Admin user listing', () => {
  it('allows an ACTIVE admin to list users with safe fields', async () => {
    const admin = await createUser({ role: 'ADMIN', name: 'Admin User', email: 'admin@example.com' });
    const donor = await createUser({
      role: 'DONOR',
      name: 'Donor User',
      email: 'donor@example.com',
      image: 'https://example.com/avatar.png',
    });

    const response = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(200);
    expect(response.body.meta).toEqual({ page: 1, pageSize: 20, total: 2 });

    const users = response.body.data as Array<Record<string, unknown>>;
    expect(users).toHaveLength(2);

    const listedDonor = users.find((user) => user.id === donor.id);
    expect(listedDonor).toEqual({
      id: donor.id,
      name: donor.name,
      email: donor.email,
      avatar: 'https://example.com/avatar.png',
      role: 'DONOR',
      status: 'ACTIVE',
    });
    expect(Object.keys(listedDonor ?? {}).sort()).toEqual([
      'avatar',
      'email',
      'id',
      'name',
      'role',
      'status',
    ]);
  });

  it('includes users with incomplete optional profile fields', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const incomplete = await createUser({
      role: 'DONOR',
      name: 'Incomplete Profile',
      email: 'incomplete@example.com',
      omitProfileFields: true,
    });

    const response = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(200);
    const users = response.body.data as Array<Record<string, unknown>>;
    const item = users.find((user) => user.id === incomplete.id);
    expect(item).toEqual({
      id: incomplete.id,
      name: 'Incomplete Profile',
      email: 'incomplete@example.com',
      avatar: null,
      role: 'DONOR',
      status: 'ACTIVE',
    });
  });

  it('never exposes password, session, account, or verification fields', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const sensitiveUser = await createUser({
      role: 'DONOR',
      name: 'Sensitive User',
      extraFields: {
        password: 'hashed-password',
        passwordHash: 'another-hash',
        sessionToken: 'secret-session-token',
        account: { providerId: 'credential', password: 'hash' },
        session: { token: 'session-token' },
        verification: { token: 'verification-token' },
        jwt: 'secret-jwt',
      },
    });

    const response = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(200);
    const raw = JSON.stringify(response.body);
    expect(raw).not.toContain('hashed-password');
    expect(raw).not.toContain('another-hash');
    expect(raw).not.toContain('secret-session-token');
    expect(raw).not.toContain('verification-token');
    expect(raw).not.toContain('secret-jwt');

    const item = (response.body.data as Array<Record<string, unknown>>).find(
      (user) => user.id === sensitiveUser.id,
    );
    expect(item).toBeDefined();
    expect(Object.keys(item ?? {}).sort()).toEqual([
      'avatar',
      'email',
      'id',
      'name',
      'role',
      'status',
    ]);
  });

  it('encourages safe access: DONOR and VOLUNTEER receive 403 and missing auth receives 401', async () => {
    const donor = await createUser({ role: 'DONOR' });
    const volunteer = await createUser({ role: 'VOLUNTEER' });

    const donorResponse = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', bearerFor(donor));
    expect(donorResponse.status).toBe(403);
    expectErrorCode(donorResponse.body, 'FORBIDDEN');

    const volunteerResponse = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', bearerFor(volunteer));
    expect(volunteerResponse.status).toBe(403);
    expectErrorCode(volunteerResponse.body, 'FORBIDDEN');

    const missingAuthResponse = await request(app).get('/api/v1/admin/users');
    expect(missingAuthResponse.status).toBe(401);
    expectErrorCode(missingAuthResponse.body, 'UNAUTHENTICATED');
  });

  it('rejects a BLOCKED admin', async () => {
    const blockedAdmin = await createUser({ role: 'ADMIN', status: 'BLOCKED' });

    const response = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', bearerFor(blockedAdmin));

    expect(response.status).toBe(403);
    expectErrorCode(response.body, 'FORBIDDEN');
  });

  it('uses default page=1 and pageSize=20 and returns pagination metadata', async () => {
    const base = new Date('2025-01-01T00:00:00.000Z');
    const admin = await createUser({
      role: 'ADMIN',
      createdAt: new Date(base.getTime() - 60_000),
    });

    const created: TestUser[] = [];
    for (let i = 0; i < 21; i += 1) {
      created.push(
        await createUser({
          role: 'DONOR',
          name: `Paged User ${i}`,
          createdAt: new Date(base.getTime() + i * 60_000),
        }),
      );
    }

    const response = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(20);
    expect(response.body.meta).toEqual({ page: 1, pageSize: 20, total: 22 });
    expect(response.body.data[0].id).toBe(created[20].id);
  });

  it('supports pagination and deterministic newest-first ordering', async () => {
    const base = new Date('2025-02-01T00:00:00.000Z');
    const admin = await createUser({
      role: 'ADMIN',
      createdAt: new Date(base.getTime() - 60_000),
    });

    const created: TestUser[] = [];
    for (let i = 0; i < 4; i += 1) {
      created.push(
        await createUser({
          role: 'DONOR',
          name: `Pagination User ${i}`,
          createdAt: new Date(base.getTime() + i * 60_000),
        }),
      );
    }

    const firstPage = await request(app)
      .get('/api/v1/admin/users?page=2&pageSize=2')
      .set('Authorization', bearerFor(admin));

    expect(firstPage.status).toBe(200);
    expect(firstPage.body.meta).toEqual({ page: 2, pageSize: 2, total: 5 });
    expect(firstPage.body.data).toHaveLength(2);
    expect(firstPage.body.data.map((user: { id: string }) => user.id)).toEqual([
      created[1].id,
      created[0].id,
    ]);
  });

  it('enforces maximum pageSize', async () => {
    const admin = await createUser({ role: 'ADMIN' });

    const allowed = await request(app)
      .get('/api/v1/admin/users?pageSize=100')
      .set('Authorization', bearerFor(admin));
    expect(allowed.status).toBe(200);

    const rejected = await request(app)
      .get('/api/v1/admin/users?pageSize=101')
      .set('Authorization', bearerFor(admin));
    expect(rejected.status).toBe(400);
    expectErrorCode(rejected.body, 'VALIDATION_ERROR');
  });

  it('filters users by ACTIVE and BLOCKED status', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const activeDonor = await createUser({ role: 'DONOR', status: 'ACTIVE' });
    const blockedDonor = await createUser({ role: 'DONOR', status: 'BLOCKED' });

    const activeResponse = await request(app)
      .get('/api/v1/admin/users?status=ACTIVE')
      .set('Authorization', bearerFor(admin));
    expect(activeResponse.status).toBe(200);
    const activeIds = (activeResponse.body.data as Array<{ id: string }>).map((user) => user.id);
    expect(activeIds).toContain(admin.id);
    expect(activeIds).toContain(activeDonor.id);
    expect(activeIds).not.toContain(blockedDonor.id);

    const blockedResponse = await request(app)
      .get('/api/v1/admin/users?status=BLOCKED')
      .set('Authorization', bearerFor(admin));
    expect(blockedResponse.status).toBe(200);
    const blockedIds = (blockedResponse.body.data as Array<{ id: string }>).map((user) => user.id);
    expect(blockedIds).toEqual([blockedDonor.id]);
  });

  it.each(['INVALID', 'active', 'blocked', ''])(
    'rejects invalid status filter "%s"',
    async (invalidStatus) => {
      const admin = await createUser({ role: 'ADMIN' });

      const response = await request(app)
        .get(`/api/v1/admin/users?status=${encodeURIComponent(invalidStatus)}`)
        .set('Authorization', bearerFor(admin));

      expect(response.status).toBe(400);
      expectErrorCode(response.body, 'VALIDATION_ERROR');
    },
  );

  it.each(['page=0', 'page=-1', 'page=abc', 'page=1.5', 'pageSize=0', 'pageSize=101', 'pageSize=abc', 'page=1&pageSize=2&unknown=1'])(
    'rejects invalid pagination query "%s"',
    async (query) => {
      const admin = await createUser({ role: 'ADMIN' });

      const response = await request(app)
        .get(`/api/v1/admin/users?${query}`)
        .set('Authorization', bearerFor(admin));

      expect(response.status).toBe(400);
      expectErrorCode(response.body, 'VALIDATION_ERROR');
    },
  );
});

describe('Admin user status management', () => {
  it('allows an admin to block an ACTIVE user and returns the safe user', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const donor = await createUser({ role: 'DONOR', status: 'ACTIVE' });
    const before = await readUser(donor.id);

    const response = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'BLOCKED' });

    expect(response.status).toBe(200);
    expect(response.body.data.user).toEqual({
      id: donor.id,
      name: donor.name,
      email: donor.email,
      avatar: null,
      role: 'DONOR',
      status: 'BLOCKED',
    });

    const after = await readUser(donor.id);
    expect(after?.status).toBe('BLOCKED');
    expect(after?.name).toBe(before?.name);
    expect(after?.email).toBe(before?.email);
    expect(after?.role).toBe(before?.role);
  });

  it('allows an admin to unblock a BLOCKED user', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const donor = await createUser({ role: 'DONOR', status: 'BLOCKED' });

    const response = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'ACTIVE' });

    expect(response.status).toBe(200);
    expect(response.body.data.user.status).toBe('ACTIVE');
    expect((await readUser(donor.id))?.status).toBe('ACTIVE');
  });

  it('treats repeated identical status updates as idempotent', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const donor = await createUser({ role: 'DONOR', status: 'BLOCKED' });

    const blockedAgain = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'BLOCKED' });
    expect(blockedAgain.status).toBe(200);
    expect(blockedAgain.body.data.user.status).toBe('BLOCKED');

    const activeFirst = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'ACTIVE' });
    expect(activeFirst.status).toBe(200);

    const activeAgain = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'ACTIVE' });
    expect(activeAgain.status).toBe(200);
    expect(activeAgain.body.data.user.status).toBe('ACTIVE');
  });

  it('rejects self-block with 409 CONFLICT', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const otherAdmin = await createUser({ role: 'ADMIN' });

    const response = await request(app)
      .patch(`/api/v1/admin/users/${admin.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'BLOCKED' });

    expect(response.status).toBe(409);
    expectErrorCode(response.body, 'CONFLICT');
    expect((await readUser(admin.id))?.status).toBe('ACTIVE');
    expect(await countActiveAdmins()).toBe(2);
  });

  it('rejects attempts to block the only ACTIVE ADMIN with 409 CONFLICT', async () => {
    const admin = await createUser({ role: 'ADMIN' });

    const response = await request(app)
      .patch(`/api/v1/admin/users/${admin.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'BLOCKED' });

    expect(response.status).toBe(409);
    expectErrorCode(response.body, 'CONFLICT');
    expect(await countActiveAdmins()).toBe(1);
  });

  it('blocking a user makes their next protected API request return 403', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const donor = await createUser({ role: 'DONOR', status: 'ACTIVE' });
    const donorToken = bearerFor(donor);

    const blockResponse = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'BLOCKED' });
    expect(blockResponse.status).toBe(200);

    const protectedResponse = await request(app)
      .get('/api/v1/me')
      .set('Authorization', donorToken);
    expect(protectedResponse.status).toBe(403);
    expectErrorCode(protectedResponse.body, 'FORBIDDEN');
  });

  it('unblocking restores access when the JWT remains valid', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const donor = await createUser({ role: 'DONOR', status: 'BLOCKED' });
    const donorToken = bearerFor(donor);

    const blockedResponse = await request(app)
      .get('/api/v1/me')
      .set('Authorization', donorToken);
    expect(blockedResponse.status).toBe(403);

    const unblockResponse = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'ACTIVE' });
    expect(unblockResponse.status).toBe(200);

    const allowedResponse = await request(app)
      .get('/api/v1/me')
      .set('Authorization', donorToken);
    expect(allowedResponse.status).toBe(200);
    expect(allowedResponse.body.data.user.id).toBe(donor.id);
  });

  it('rejects non-admin roles for status updates', async () => {
    const donor = await createUser({ role: 'DONOR' });
    const volunteer = await createUser({ role: 'VOLUNTEER' });
    const target = await createUser({ role: 'DONOR' });

    for (const actor of [donor, volunteer]) {
      const response = await request(app)
        .patch(`/api/v1/admin/users/${target.id}/status`)
        .set('Authorization', bearerFor(actor))
        .send({ status: 'BLOCKED' });
      expect(response.status).toBe(403);
      expectErrorCode(response.body, 'FORBIDDEN');
    }

    expect((await readUser(target.id))?.status).toBe('ACTIVE');
  });

  it('returns 400 for invalid ObjectId, 404 for missing user, and 400 for invalid body fields', async () => {
    const admin = await createUser({ role: 'ADMIN' });

    const invalidId = await request(app)
      .patch('/api/v1/admin/users/not-an-object-id/status')
      .set('Authorization', bearerFor(admin))
      .send({ status: 'BLOCKED' });
    expect(invalidId.status).toBe(400);
    expectErrorCode(invalidId.body, 'VALIDATION_ERROR');

    const missingUser = await request(app)
      .patch(`/api/v1/admin/users/${new ObjectId().toHexString()}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'BLOCKED' });
    expect(missingUser.status).toBe(404);
    expectErrorCode(missingUser.body, 'NOT_FOUND');

    for (const body of [
      {},
      { status: 'INVALID' },
      { status: 'blocked' },
      { status: 'BLOCKED', role: 'ADMIN' },
      { status: 'BLOCKED', email: 'hacked@example.com' },
    ]) {
      const response = await request(app)
        .patch(`/api/v1/admin/users/${new ObjectId().toHexString()}/status`)
        .set('Authorization', bearerFor(admin))
        .send(body);
      expect(response.status).toBe(400);
      expectErrorCode(response.body, 'VALIDATION_ERROR');
    }
  });
});

describe('Admin user role management', () => {
  it('promotes a DONOR to VOLUNTEER', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const donor = await createUser({ role: 'DONOR' });

    const response = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/role`)
      .set('Authorization', bearerFor(admin))
      .send({ role: 'VOLUNTEER' });

    expect(response.status).toBe(200);
    expect(response.body.data.user).toEqual({
      id: donor.id,
      name: donor.name,
      email: donor.email,
      avatar: null,
      role: 'VOLUNTEER',
      status: 'ACTIVE',
    });
    expect((await readUser(donor.id))?.role).toBe('VOLUNTEER');
  });

  it('promotes a DONOR to ADMIN', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const donor = await createUser({ role: 'DONOR' });

    const response = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/role`)
      .set('Authorization', bearerFor(admin))
      .send({ role: 'ADMIN' });

    expect(response.status).toBe(200);
    expect(response.body.data.user.role).toBe('ADMIN');
    expect((await readUser(donor.id))?.role).toBe('ADMIN');
  });

  it('promotes a VOLUNTEER to ADMIN', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const volunteer = await createUser({ role: 'VOLUNTEER' });

    const response = await request(app)
      .patch(`/api/v1/admin/users/${volunteer.id}/role`)
      .set('Authorization', bearerFor(admin))
      .send({ role: 'ADMIN' });

    expect(response.status).toBe(200);
    expect(response.body.data.user.role).toBe('ADMIN');
    expect((await readUser(volunteer.id))?.role).toBe('ADMIN');
  });

  it('rejects self-demotion with 409 CONFLICT', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    await createUser({ role: 'ADMIN' });

    const response = await request(app)
      .patch(`/api/v1/admin/users/${admin.id}/role`)
      .set('Authorization', bearerFor(admin))
      .send({ role: 'VOLUNTEER' });

    expect(response.status).toBe(409);
    expectErrorCode(response.body, 'CONFLICT');
    expect((await readUser(admin.id))?.role).toBe('ADMIN');
    expect(await countActiveAdmins()).toBe(2);
  });

  it('rejects demoting the only ACTIVE ADMIN with 409 CONFLICT', async () => {
    const admin = await createUser({ role: 'ADMIN' });

    const response = await request(app)
      .patch(`/api/v1/admin/users/${admin.id}/role`)
      .set('Authorization', bearerFor(admin))
      .send({ role: 'VOLUNTEER' });

    expect(response.status).toBe(409);
    expectErrorCode(response.body, 'CONFLICT');
    expect((await readUser(admin.id))?.role).toBe('ADMIN');
    expect(await countActiveAdmins()).toBe(1);
  });

  it('allows demoting another admin when another active admin remains', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const otherAdmin = await createUser({ role: 'ADMIN' });

    const response = await request(app)
      .patch(`/api/v1/admin/users/${otherAdmin.id}/role`)
      .set('Authorization', bearerFor(admin))
      .send({ role: 'VOLUNTEER' });

    expect(response.status).toBe(200);
    expect(response.body.data.user.role).toBe('VOLUNTEER');
    expect(await countActiveAdmins()).toBe(1);
  });

  it('rejects non-admin roles and invalid role values', async () => {
    const donor = await createUser({ role: 'DONOR' });
    const volunteer = await createUser({ role: 'VOLUNTEER' });
    const admin = await createUser({ role: 'ADMIN' });
    const target = await createUser({ role: 'DONOR' });

    for (const actor of [donor, volunteer]) {
      const response = await request(app)
        .patch(`/api/v1/admin/users/${target.id}/role`)
        .set('Authorization', bearerFor(actor))
        .send({ role: 'ADMIN' });
      expect(response.status).toBe(403);
      expectErrorCode(response.body, 'FORBIDDEN');
    }

    for (const body of [
      {},
      { role: 'DONOR' },
      { role: 'SUPERADMIN' },
      { role: 'admin' },
      { role: 'ADMIN', status: 'BLOCKED' },
      { role: 'ADMIN', email: 'hacked@example.com' },
    ]) {
      const response = await request(app)
        .patch(`/api/v1/admin/users/${target.id}/role`)
        .set('Authorization', bearerFor(admin))
        .send(body);
      expect(response.status).toBe(400);
      expectErrorCode(response.body, 'VALIDATION_ERROR');
    }

    expect((await readUser(target.id))?.role).toBe('DONOR');
  });

  it('returns 400 for invalid ObjectId and 404 for missing user on role update', async () => {
    const admin = await createUser({ role: 'ADMIN' });

    const invalidId = await request(app)
      .patch('/api/v1/admin/users/not-an-object-id/role')
      .set('Authorization', bearerFor(admin))
      .send({ role: 'ADMIN' });
    expect(invalidId.status).toBe(400);
    expectErrorCode(invalidId.body, 'VALIDATION_ERROR');

    const missingUser = await request(app)
      .patch(`/api/v1/admin/users/${new ObjectId().toHexString()}/role`)
      .set('Authorization', bearerFor(admin))
      .send({ role: 'ADMIN' });
    expect(missingUser.status).toBe(404);
    expectErrorCode(missingUser.body, 'NOT_FOUND');
  });

  it('makes role changes effective on the next protected request', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const donor = await createUser({ role: 'DONOR' });
    const donorToken = bearerFor(donor);

    const beforePromotion = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', donorToken);
    expect(beforePromotion.status).toBe(403);

    const promotion = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/role`)
      .set('Authorization', bearerFor(admin))
      .send({ role: 'ADMIN' });
    expect(promotion.status).toBe(200);

    const afterPromotion = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', donorToken);
    expect(afterPromotion.status).toBe(200);

    const demotion = await request(app)
      .patch(`/api/v1/admin/users/${donor.id}/role`)
      .set('Authorization', bearerFor(admin))
      .send({ role: 'VOLUNTEER' });
    expect(demotion.status).toBe(200);

    const afterDemotion = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', donorToken);
    expect(afterDemotion.status).toBe(403);
    expectErrorCode(afterDemotion.body, 'FORBIDDEN');
  });
});

describe('Admin user management concurrency and last-admin protection', () => {
  it('never leaves zero ACTIVE ADMINS when two admins concurrently block each other', async () => {
    const adminOne = await createUser({ role: 'ADMIN', name: 'Admin One' });
    const adminTwo = await createUser({ role: 'ADMIN', name: 'Admin Two' });

    const [first, second] = await Promise.all([
      request(app)
        .patch(`/api/v1/admin/users/${adminTwo.id}/status`)
        .set('Authorization', bearerFor(adminOne))
        .send({ status: 'BLOCKED' }),
      request(app)
        .patch(`/api/v1/admin/users/${adminOne.id}/status`)
        .set('Authorization', bearerFor(adminTwo))
        .send({ status: 'BLOCKED' }),
    ]);

    const responses = [first, second];
    const successes = responses.filter((response) => response.status === 200);
    expect(successes).toHaveLength(1);
    expect(await countActiveAdmins()).toBeGreaterThanOrEqual(1);
    expect(await countActiveAdmins()).toBeLessThanOrEqual(2);

    for (const response of responses) {
      if (response.status !== 200) {
        expect([403, 409]).toContain(response.status);
      }
    }
  });

  it('never leaves zero ACTIVE ADMINS when two admins concurrently demote each other', async () => {
    const adminOne = await createUser({ role: 'ADMIN', name: 'Admin One' });
    const adminTwo = await createUser({ role: 'ADMIN', name: 'Admin Two' });

    const [first, second] = await Promise.all([
      request(app)
        .patch(`/api/v1/admin/users/${adminTwo.id}/role`)
        .set('Authorization', bearerFor(adminOne))
        .send({ role: 'VOLUNTEER' }),
      request(app)
        .patch(`/api/v1/admin/users/${adminOne.id}/role`)
        .set('Authorization', bearerFor(adminTwo))
        .send({ role: 'VOLUNTEER' }),
    ]);

    const responses = [first, second];
    const successes = responses.filter((response) => response.status === 200);
    expect(successes).toHaveLength(1);
    expect(await countActiveAdmins()).toBeGreaterThanOrEqual(1);
    expect(await countActiveAdmins()).toBeLessThanOrEqual(2);

    for (const response of responses) {
      if (response.status !== 200) {
        expect([403, 409]).toContain(response.status);
      }
    }
  });

  it('preserves one ACTIVE ADMIN when multiple admins perform concurrent blocks', async () => {
    const adminOne = await createUser({ role: 'ADMIN', name: 'Admin One' });
    const adminTwo = await createUser({ role: 'ADMIN', name: 'Admin Two' });
    const adminThree = await createUser({ role: 'ADMIN', name: 'Admin Three' });

    const responses = await Promise.all([
      request(app)
        .patch(`/api/v1/admin/users/${adminTwo.id}/status`)
        .set('Authorization', bearerFor(adminOne))
        .send({ status: 'BLOCKED' }),
      request(app)
        .patch(`/api/v1/admin/users/${adminOne.id}/status`)
        .set('Authorization', bearerFor(adminThree))
        .send({ status: 'BLOCKED' }),
    ]);

    expect(responses.some((response) => response.status === 200)).toBe(true);
    expect(await countActiveAdmins()).toBeGreaterThanOrEqual(1);
  });

  it('preserves one ACTIVE ADMIN when multiple admins perform concurrent demotions', async () => {
    const adminOne = await createUser({ role: 'ADMIN', name: 'Admin One' });
    const adminTwo = await createUser({ role: 'ADMIN', name: 'Admin Two' });
    const adminThree = await createUser({ role: 'ADMIN', name: 'Admin Three' });

    const responses = await Promise.all([
      request(app)
        .patch(`/api/v1/admin/users/${adminTwo.id}/role`)
        .set('Authorization', bearerFor(adminOne))
        .send({ role: 'VOLUNTEER' }),
      request(app)
        .patch(`/api/v1/admin/users/${adminOne.id}/role`)
        .set('Authorization', bearerFor(adminThree))
        .send({ role: 'VOLUNTEER' }),
    ]);

    expect(responses.some((response) => response.status === 200)).toBe(true);
    expect(await countActiveAdmins()).toBeGreaterThanOrEqual(1);
  });
});

describe('Admin user transaction protection', () => {
  it('rolls back guard and user state when a business rule rejects the mutation', async () => {
    const { ensureAdminGuardDocument } = await import(
      '../src/modules/admin-user/admin-user.repository.js'
    );
    const admin = await createUser({ role: 'ADMIN' });
    await ensureAdminGuardDocument();
    const guardBefore = await readGuardVersion();

    const selfBlock = await request(app)
      .patch(`/api/v1/admin/users/${admin.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'BLOCKED' });
    expect(selfBlock.status).toBe(409);
    expectErrorCode(selfBlock.body, 'CONFLICT');
    expect(await readGuardVersion()).toBe(guardBefore);
    expect((await readUser(admin.id))?.status).toBe('ACTIVE');

    const selfDemotion = await request(app)
      .patch(`/api/v1/admin/users/${admin.id}/role`)
      .set('Authorization', bearerFor(admin))
      .send({ role: 'VOLUNTEER' });
    expect(selfDemotion.status).toBe(409);
    expectErrorCode(selfDemotion.body, 'CONFLICT');
    expect(await readGuardVersion()).toBe(guardBefore);
    expect((await readUser(admin.id))?.role).toBe('ADMIN');
  });

  it('retries transient transaction conflicts through the shared guard document', async () => {
    const { withAdminManagementTransaction } = await import(
      '../src/modules/admin-user/admin-user.repository.js'
    );
    const { ensureAdminGuardDocument } = await import(
      '../src/modules/admin-user/admin-user.repository.js'
    );
    await ensureAdminGuardDocument();
    const guardBefore = await readGuardVersion();

    const results = await Promise.all([
      withAdminManagementTransaction(async (session) => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        await db
          .collection('coordinationLocks')
          .findOne({ _id: 'admin-user-management-guard' }, { session });
        return 'first';
      }),
      withAdminManagementTransaction(async (session) => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        await db
          .collection('coordinationLocks')
          .findOne({ _id: 'admin-user-management-guard' }, { session });
        return 'second';
      }),
    ]);

    expect(results.sort()).toEqual(['first', 'second']);
    expect(await readGuardVersion()).toBe(guardBefore + 2);
  });

  it('succeeds for concurrent independent admin mutations through transaction retry', async () => {
    const adminA = await createUser({ role: 'ADMIN', name: 'Admin A' });
    const adminB = await createUser({ role: 'ADMIN', name: 'Admin B' });
    const adminC = await createUser({ role: 'ADMIN', name: 'Admin C' });
    const adminD = await createUser({ role: 'ADMIN', name: 'Admin D' });

    const { ensureAdminGuardDocument } = await import(
      '../src/modules/admin-user/admin-user.repository.js'
    );
    await ensureAdminGuardDocument();
    const guardBefore = await readGuardVersion();

    const [first, second] = await Promise.all([
      request(app)
        .patch(`/api/v1/admin/users/${adminD.id}/status`)
        .set('Authorization', bearerFor(adminA))
        .send({ status: 'BLOCKED' }),
      request(app)
        .patch(`/api/v1/admin/users/${adminC.id}/status`)
        .set('Authorization', bearerFor(adminB))
        .send({ status: 'BLOCKED' }),
    ]);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(await countActiveAdmins()).toBe(2);
    expect(await readGuardVersion()).toBe(guardBefore + 2);
  });

  it('initializes the shared guard document idempotently under concurrent initialization', async () => {
    const { ensureAdminGuardDocument } = await import(
      '../src/modules/admin-user/admin-user.repository.js'
    );
    await db
      .collection('coordinationLocks')
      .deleteOne({ _id: 'admin-user-management-guard' });

    await Promise.all(
      Array.from({ length: 5 }, () => ensureAdminGuardDocument()),
    );

    const docs = await db
      .collection('coordinationLocks')
      .find({ _id: 'admin-user-management-guard' })
      .toArray();
    expect(docs).toHaveLength(1);
    expect(docs[0]?.version).toBe(0);
  });
});
