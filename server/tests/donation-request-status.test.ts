import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient, ObjectId, type Db } from 'mongodb';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { DonationRequestDocument } from '../src/modules/donation-request/donation-request.types.js';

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
type FinalStatus = 'done' | 'canceled';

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
const createdRequestIds: ObjectId[] = [];

async function createUser(
  role: Role = 'DONOR',
  status: AccountStatus = 'ACTIVE',
  overrides: Partial<TestUser> = {},
): Promise<TestUser> {
  const _id = new ObjectId();
  const name = overrides.name ?? `${role} User ${_id.toHexString().slice(-4)}`;
  const email = overrides.email ?? `${_id.toHexString()}@example.com`;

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

async function createDonationRequest(
  requester: TestUser,
  overrides: Partial<Omit<DonationRequestDocument, '_id'>> = {},
): Promise<{ id: string; doc: DonationRequestDocument }> {
  const _id = new ObjectId();
  const now = new Date();
  const doc: DonationRequestDocument = {
    _id,
    requesterId: new ObjectId(requester.id),
    requesterName: requester.name,
    requesterEmail: requester.email,
    recipientName: 'Recipient Name',
    recipientDistrict: 'Dhaka',
    recipientUpazila: 'Savar',
    hospitalName: 'Dhaka Medical College Hospital',
    fullAddress: 'Zahir Raihan Rd, Dhaka',
    bloodGroup: 'O+',
    donationDate: '2026-12-31',
    donationTime: '10:00',
    requestMessage: 'Need blood urgently',
    status: 'pending',
    donatedByUserId: null,
    donatedByName: null,
    donatedByEmail: null,
    donatedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };

  await db.collection<DonationRequestDocument>('donationRequests').insertOne(doc);
  createdRequestIds.push(_id);

  return { id: _id.toHexString(), doc };
}

async function createConfirmedRequest(
  requester: TestUser,
  donor: TestUser,
): Promise<{ id: string; doc: DonationRequestDocument }> {
  return createDonationRequest(requester, {
    status: 'inprogress',
    donatedByUserId: new ObjectId(donor.id),
    donatedByName: donor.name,
    donatedByEmail: donor.email,
    donatedAt: new Date(),
  });
}

async function readRequest(id: string): Promise<DonationRequestDocument | null> {
  return db.collection<DonationRequestDocument>('donationRequests').findOne({ _id: new ObjectId(id) });
}

function expectErrorCode(body: unknown, code: string): void {
  expect((body as { error?: { code?: string } }).error?.code).toBe(code);
}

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
  if (db) {
    if (createdRequestIds.length > 0) {
      await db
        .collection('donationRequests')
        .deleteMany({ _id: { $in: [...createdRequestIds] } });
    }
    if (createdUserIds.length > 0) {
      await db.collection('user').deleteMany({ _id: { $in: [...createdUserIds] } });
    }
  }
  createdRequestIds.length = 0;
  createdUserIds.length = 0;
  jwtState.tokens.clear();
});

afterAll(async () => {
  await mongoClient?.close();
  await mongod?.stop();
});

describe('PATCH /api/v1/donation-requests/:id/confirm', () => {
  it('allows an ACTIVE donor to confirm a pending request and saves authenticated donor info', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR', 'ACTIVE', {
      name: 'Confirming Donor',
      email: 'confirming-donor@example.com',
    });
    const { id } = await createDonationRequest(requester);
    const before = Date.now();

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/confirm`)
      .set('Authorization', bearerFor(donor));

    expect(response.status).toBe(200);
    const updated = response.body.data.request;
    expect(updated.id).toBe(id);
    expect(updated.status).toBe('inprogress');
    expect(updated.donatedByUserId).toBe(donor.id);
    expect(updated.donatedByName).toBe(donor.name);
    expect(updated.donatedByEmail).toBe(donor.email);
    expect(updated.donatedAt).not.toBeNull();
    expect(Date.parse(updated.donatedAt)).toBeGreaterThanOrEqual(before);
    expect(updated.requesterId).toBe(requester.id);
    expect(updated.requesterName).toBe(requester.name);
    expect(updated.requesterEmail).toBe(requester.email);

    const stored = await readRequest(id);
    expect(stored?.status).toBe('inprogress');
    expect(stored?.donatedByUserId?.toHexString()).toBe(donor.id);
    expect(stored?.donatedByName).toBe(donor.name);
    expect(stored?.donatedByEmail).toBe(donor.email);
    expect(stored?.donatedAt).toBeInstanceOf(Date);
  });

  it('accepts an empty JSON object body', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const { id } = await createDonationRequest(requester);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/confirm`)
      .set('Authorization', bearerFor(donor))
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.request.status).toBe('inprogress');
  });

  it('rejects client-supplied donor/protected fields and leaves the request untouched', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const fakeDonor = await createUser('DONOR');
    const { id } = await createDonationRequest(requester);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/confirm`)
      .set('Authorization', bearerFor(donor))
      .send({
        donatedByUserId: fakeDonor.id,
        donatedByName: 'Fake Donor',
        donatedByEmail: 'fake@example.com',
        status: 'done',
        recipientName: 'Hacked Recipient',
      });

    expect(response.status).toBe(400);
    expectErrorCode(response.body, 'VALIDATION_ERROR');

    const stored = await readRequest(id);
    expect(stored?.status).toBe('pending');
    expect(stored?.donatedByUserId).toBeNull();
    expect(stored?.donatedByName).toBeNull();
    expect(stored?.donatedByEmail).toBeNull();
    expect(stored?.recipientName).toBe('Recipient Name');
  });

  it('rejects duplicate confirmation by the same donor', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const { id } = await createConfirmedRequest(requester, donor);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/confirm`)
      .set('Authorization', bearerFor(donor));

    expect(response.status).toBe(409);
    expectErrorCode(response.body, 'INVALID_STATE_TRANSITION');

    const stored = await readRequest(id);
    expect(stored?.status).toBe('inprogress');
    expect(stored?.donatedByUserId?.toHexString()).toBe(donor.id);
  });

  it('rejects confirmation of an already confirmed request by another donor and keeps the first donor', async () => {
    const requester = await createUser('DONOR');
    const firstDonor = await createUser('DONOR');
    const secondDonor = await createUser('DONOR');
    const { id } = await createConfirmedRequest(requester, firstDonor);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/confirm`)
      .set('Authorization', bearerFor(secondDonor));

    expect(response.status).toBe(409);
    expectErrorCode(response.body, 'INVALID_STATE_TRANSITION');

    const stored = await readRequest(id);
    expect(stored?.status).toBe('inprogress');
    expect(stored?.donatedByUserId?.toHexString()).toBe(firstDonor.id);
    expect(stored?.donatedByEmail).toBe(firstDonor.email);
  });

  it.each<FinalStatus>(['done', 'canceled'])(
    'rejects confirmation of a %s request',
    async (terminalStatus) => {
      const requester = await createUser('DONOR');
      const donor = await createUser('DONOR');
      const { id } = await createDonationRequest(requester, {
        status: terminalStatus,
        donatedByUserId: null,
        donatedByName: null,
        donatedByEmail: null,
        donatedAt: null,
      });

      const response = await request(app)
        .patch(`/api/v1/donation-requests/${id}/confirm`)
        .set('Authorization', bearerFor(donor));

      expect(response.status).toBe(409);
      expectErrorCode(response.body, 'INVALID_STATE_TRANSITION');

      const stored = await readRequest(id);
      expect(stored?.status).toBe(terminalStatus);
      expect(stored?.donatedByUserId).toBeNull();
    },
  );

  it('rejects missing JWT', async () => {
    const requester = await createUser('DONOR');
    const { id } = await createDonationRequest(requester);

    const response = await request(app).patch(`/api/v1/donation-requests/${id}/confirm`);

    expect(response.status).toBe(401);
    expectErrorCode(response.body, 'UNAUTHENTICATED');
  });

  it('rejects an invalid JWT', async () => {
    const requester = await createUser('DONOR');
    const { id } = await createDonationRequest(requester);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/confirm`)
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);
    expectErrorCode(response.body, 'UNAUTHENTICATED');
  });

  it('rejects a BLOCKED donor', async () => {
    const requester = await createUser('DONOR');
    const blockedDonor = await createUser('DONOR', 'BLOCKED');
    const { id } = await createDonationRequest(requester);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/confirm`)
      .set('Authorization', bearerFor(blockedDonor));

    expect(response.status).toBe(403);
    expectErrorCode(response.body, 'FORBIDDEN');

    const stored = await readRequest(id);
    expect(stored?.status).toBe('pending');
  });

  it.each<Role>(['VOLUNTEER', 'ADMIN'])('rejects confirmation by %s', async (role) => {
    const requester = await createUser('DONOR');
    const actor = await createUser(role);
    const { id } = await createDonationRequest(requester);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/confirm`)
      .set('Authorization', bearerFor(actor));

    expect(response.status).toBe(403);
    expectErrorCode(response.body, 'FORBIDDEN');

    const stored = await readRequest(id);
    expect(stored?.status).toBe('pending');
  });

  it('rejects an invalid ObjectId', async () => {
    const donor = await createUser('DONOR');

    const response = await request(app)
      .patch('/api/v1/donation-requests/not-a-valid-object-id/confirm')
      .set('Authorization', bearerFor(donor));

    expect(response.status).toBe(400);
    expectErrorCode(response.body, 'VALIDATION_ERROR');
  });

  it('returns 404 for a nonexistent request', async () => {
    const donor = await createUser('DONOR');

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${new ObjectId().toHexString()}/confirm`)
      .set('Authorization', bearerFor(donor));

    expect(response.status).toBe(404);
    expectErrorCode(response.body, 'NOT_FOUND');
  });
});

describe('Donor status updates', () => {
  it.each<FinalStatus>(['done', 'canceled'])(
    'allows the confirming donor to mark an inprogress request as %s',
    async (targetStatus) => {
      const requester = await createUser('DONOR');
      const donor = await createUser('DONOR');
      const { id } = await createConfirmedRequest(requester, donor);

      const response = await request(app)
        .patch(`/api/v1/donation-requests/${id}/status`)
        .set('Authorization', bearerFor(donor))
        .send({ status: targetStatus });

      expect(response.status).toBe(200);
      const updated = response.body.data.request;
      expect(updated.status).toBe(targetStatus);
      expect(updated.donatedByUserId).toBe(donor.id);
      expect(updated.donatedByName).toBe(donor.name);
      expect(updated.donatedByEmail).toBe(donor.email);
      expect(updated.requesterId).toBe(requester.id);
      expect(updated.recipientName).toBe('Recipient Name');

      const stored = await readRequest(id);
      expect(stored?.status).toBe(targetStatus);
      expect(stored?.donatedByUserId?.toHexString()).toBe(donor.id);
    },
  );

  it('does not allow a donor to update another donor’s confirmed request', async () => {
    const requester = await createUser('DONOR');
    const confirmingDonor = await createUser('DONOR');
    const otherDonor = await createUser('DONOR');
    const { id } = await createConfirmedRequest(requester, confirmingDonor);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/status`)
      .set('Authorization', bearerFor(otherDonor))
      .send({ status: 'done' });

    expect(response.status).toBe(404);
    expectErrorCode(response.body, 'NOT_FOUND');

    const stored = await readRequest(id);
    expect(stored?.status).toBe('inprogress');
    expect(stored?.donatedByUserId?.toHexString()).toBe(confirmingDonor.id);
  });

  it('does not allow a donor to update an unconfirmed pending request', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const { id } = await createDonationRequest(requester);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/status`)
      .set('Authorization', bearerFor(donor))
      .send({ status: 'done' });

    expect(response.status).toBe(409);
    expectErrorCode(response.body, 'INVALID_STATE_TRANSITION');

    const stored = await readRequest(id);
    expect(stored?.status).toBe('pending');
  });

  it.each<FinalStatus>(['done', 'canceled'])(
    'does not allow a donor to update a %s request again',
    async (terminalStatus) => {
      const requester = await createUser('DONOR');
      const donor = await createUser('DONOR');
      const { id } = await createDonationRequest(requester, {
        status: terminalStatus,
        donatedByUserId: new ObjectId(donor.id),
        donatedByName: donor.name,
        donatedByEmail: donor.email,
        donatedAt: new Date(),
      });

      const response = await request(app)
        .patch(`/api/v1/donation-requests/${id}/status`)
        .set('Authorization', bearerFor(donor))
        .send({ status: terminalStatus === 'done' ? 'canceled' : 'done' });

      expect(response.status).toBe(409);
      expectErrorCode(response.body, 'INVALID_STATE_TRANSITION');

      const stored = await readRequest(id);
      expect(stored?.status).toBe(terminalStatus);
    },
  );

  it('rejects protected fields injected with a donor status update', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const otherDonor = await createUser('DONOR');
    const { id } = await createConfirmedRequest(requester, donor);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/status`)
      .set('Authorization', bearerFor(donor))
      .send({
        status: 'done',
        recipientName: 'Hacked Recipient',
        bloodGroup: 'A+',
        requesterName: 'Hacked Requester',
        donatedByUserId: otherDonor.id,
        donatedByName: 'Fake Donor',
        donatedByEmail: 'fake@example.com',
      });

    expect(response.status).toBe(400);
    expectErrorCode(response.body, 'VALIDATION_ERROR');

    const stored = await readRequest(id);
    expect(stored?.status).toBe('inprogress');
    expect(stored?.recipientName).toBe('Recipient Name');
    expect(stored?.bloodGroup).toBe('O+');
    expect(stored?.requesterName).toBe(requester.name);
    expect(stored?.donatedByUserId?.toHexString()).toBe(donor.id);
    expect(stored?.donatedByName).toBe(donor.name);
  });

  it.each(['pending', 'inprogress', 'invalid', ''])(
    'rejects invalid donor status value "%s"',
    async (invalidStatus) => {
      const requester = await createUser('DONOR');
      const donor = await createUser('DONOR');
      const { id } = await createConfirmedRequest(requester, donor);

      const response = await request(app)
        .patch(`/api/v1/donation-requests/${id}/status`)
        .set('Authorization', bearerFor(donor))
        .send({ status: invalidStatus });

      expect(response.status).toBe(400);
      expectErrorCode(response.body, 'VALIDATION_ERROR');

      const stored = await readRequest(id);
      expect(stored?.status).toBe('inprogress');
    },
  );

  it('rejects a missing status field', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const { id } = await createConfirmedRequest(requester, donor);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/status`)
      .set('Authorization', bearerFor(donor))
      .send({});

    expect(response.status).toBe(400);
    expectErrorCode(response.body, 'VALIDATION_ERROR');
  });

  it('rejects missing JWT on status update', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const { id } = await createConfirmedRequest(requester, donor);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/status`)
      .send({ status: 'done' });

    expect(response.status).toBe(401);
    expectErrorCode(response.body, 'UNAUTHENTICATED');
  });

  it('rejects invalid ObjectId and nonexistent request on status update', async () => {
    const donor = await createUser('DONOR');

    const invalidResponse = await request(app)
      .patch('/api/v1/donation-requests/not-a-valid-object-id/status')
      .set('Authorization', bearerFor(donor))
      .send({ status: 'done' });
    expect(invalidResponse.status).toBe(400);
    expectErrorCode(invalidResponse.body, 'VALIDATION_ERROR');

    const missingResponse = await request(app)
      .patch(`/api/v1/donation-requests/${new ObjectId().toHexString()}/status`)
      .set('Authorization', bearerFor(donor))
      .send({ status: 'done' });
    expect(missingResponse.status).toBe(404);
    expectErrorCode(missingResponse.body, 'NOT_FOUND');
  });
});

describe('Volunteer status permissions', () => {
  it.each<FinalStatus>(['done', 'canceled'])(
    'allows an ACTIVE volunteer to update any confirmed request to %s',
    async (targetStatus) => {
      const requester = await createUser('DONOR');
      const donor = await createUser('DONOR');
      const volunteer = await createUser('VOLUNTEER');
      const { id } = await createConfirmedRequest(requester, donor);

      const response = await request(app)
        .patch(`/api/v1/donation-requests/${id}/status`)
        .set('Authorization', bearerFor(volunteer))
        .send({ status: targetStatus });

      expect(response.status).toBe(200);
      const updated = response.body.data.request;
      expect(updated.status).toBe(targetStatus);
      expect(updated.donatedByUserId).toBe(donor.id);
      expect(updated.donatedByName).toBe(donor.name);
      expect(updated.requesterId).toBe(requester.id);
      expect(updated.recipientName).toBe('Recipient Name');

      const stored = await readRequest(id);
      expect(stored?.status).toBe(targetStatus);
      expect(stored?.donatedByUserId?.toHexString()).toBe(donor.id);
    },
  );

  it('does not allow a volunteer to change pending or terminal requests', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const volunteer = await createUser('VOLUNTEER');
    const pending = await createDonationRequest(requester);
    const done = await createDonationRequest(requester, {
      status: 'done',
      donatedByUserId: new ObjectId(donor.id),
      donatedByName: donor.name,
      donatedByEmail: donor.email,
      donatedAt: new Date(),
    });
    const canceled = await createDonationRequest(requester, {
      status: 'canceled',
      donatedByUserId: new ObjectId(donor.id),
      donatedByName: donor.name,
      donatedByEmail: donor.email,
      donatedAt: new Date(),
    });

    const pendingResponse = await request(app)
      .patch(`/api/v1/donation-requests/${pending.id}/status`)
      .set('Authorization', bearerFor(volunteer))
      .send({ status: 'done' });
    expect(pendingResponse.status).toBe(409);
    expectErrorCode(pendingResponse.body, 'INVALID_STATE_TRANSITION');

    const doneResponse = await request(app)
      .patch(`/api/v1/donation-requests/${done.id}/status`)
      .set('Authorization', bearerFor(volunteer))
      .send({ status: 'canceled' });
    expect(doneResponse.status).toBe(409);
    expectErrorCode(doneResponse.body, 'INVALID_STATE_TRANSITION');

    const canceledResponse = await request(app)
      .patch(`/api/v1/donation-requests/${canceled.id}/status`)
      .set('Authorization', bearerFor(volunteer))
      .send({ status: 'done' });
    expect(canceledResponse.status).toBe(409);
    expectErrorCode(canceledResponse.body, 'INVALID_STATE_TRANSITION');

    expect((await readRequest(pending.id))?.status).toBe('pending');
    expect((await readRequest(done.id))?.status).toBe('done');
    expect((await readRequest(canceled.id))?.status).toBe('canceled');
  });

  it('allows only done/canceled statuses for volunteers and rejects protected fields', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const volunteer = await createUser('VOLUNTEER');
    const { id } = await createConfirmedRequest(requester, donor);

    for (const invalidBody of [
      { status: 'pending' },
      { status: 'inprogress' },
      { status: 'done', recipientName: 'Hacked Recipient' },
      { status: 'done', bloodGroup: 'A+' },
      { status: 'done', requesterName: 'Hacked Requester' },
      { status: 'done', donatedByName: 'Fake Donor' },
      { status: 'done', donatedByUserId: new ObjectId(donor.id).toHexString() },
    ]) {
      const response = await request(app)
        .patch(`/api/v1/donation-requests/${id}/status`)
        .set('Authorization', bearerFor(volunteer))
        .send(invalidBody);
      expect(response.status).toBe(400);
      expectErrorCode(response.body, 'VALIDATION_ERROR');
    }

    const stored = await readRequest(id);
    expect(stored?.status).toBe('inprogress');
    expect(stored?.recipientName).toBe('Recipient Name');
    expect(stored?.bloodGroup).toBe('O+');
    expect(stored?.requesterName).toBe(requester.name);
    expect(stored?.donatedByName).toBe(donor.name);
  });

  it('does not allow a volunteer to edit request fields via PATCH /:id', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const volunteer = await createUser('VOLUNTEER');
    const { id } = await createConfirmedRequest(requester, donor);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}`)
      .set('Authorization', bearerFor(volunteer))
      .send({ recipientName: 'Changed By Volunteer' });

    expect(response.status).toBe(403);
    expectErrorCode(response.body, 'FORBIDDEN');

    const stored = await readRequest(id);
    expect(stored?.recipientName).toBe('Recipient Name');
  });

  it('does not allow a volunteer to create or delete requests or confirm donations', async () => {
    const requester = await createUser('DONOR');
    const volunteer = await createUser('VOLUNTEER');
    const { id } = await createDonationRequest(requester);

    const createResponse = await request(app)
      .post('/api/v1/donation-requests')
      .set('Authorization', bearerFor(volunteer))
      .send({
        recipientName: 'Recipient',
        recipientDistrict: 'Dhaka',
        recipientUpazila: 'Savar',
        hospitalName: 'Hospital',
        fullAddress: '123 Road',
        bloodGroup: 'A+',
        donationDate: '2026-12-31',
        donationTime: '10:00',
        requestMessage: 'Need blood',
      });
    expect(createResponse.status).toBe(403);
    expectErrorCode(createResponse.body, 'FORBIDDEN');

    const confirmResponse = await request(app)
      .patch(`/api/v1/donation-requests/${id}/confirm`)
      .set('Authorization', bearerFor(volunteer));
    expect(confirmResponse.status).toBe(403);
    expectErrorCode(confirmResponse.body, 'FORBIDDEN');

    const deleteResponse = await request(app)
      .delete(`/api/v1/donation-requests/${id}`)
      .set('Authorization', bearerFor(volunteer));
    expect(deleteResponse.status).toBe(403);
    expectErrorCode(deleteResponse.body, 'FORBIDDEN');

    expect(await readRequest(id)).not.toBeNull();
  });

  it('rejects a BLOCKED volunteer', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const blockedVolunteer = await createUser('VOLUNTEER', 'BLOCKED');
    const { id } = await createConfirmedRequest(requester, donor);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/status`)
      .set('Authorization', bearerFor(blockedVolunteer))
      .send({ status: 'done' });

    expect(response.status).toBe(403);
    expectErrorCode(response.body, 'FORBIDDEN');

    const stored = await readRequest(id);
    expect(stored?.status).toBe('inprogress');
  });

  it('preserves volunteer ability to view and filter all requests', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const volunteer = await createUser('VOLUNTEER');
    const pending = await createDonationRequest(requester);
    const confirmed = await createConfirmedRequest(requester, donor);

    const response = await request(app)
      .get('/api/v1/donation-requests?status=pending')
      .set('Authorization', bearerFor(volunteer));

    expect(response.status).toBe(200);
    const ids = (response.body.data as Array<{ id: string }>).map((item) => item.id);
    expect(ids).toContain(pending.id);
    expect(ids).not.toContain(confirmed.id);
  });
});

describe('Admin status permissions', () => {
  it.each<FinalStatus>(['done', 'canceled'])(
    'allows an admin to update the status of any confirmed request to %s',
    async (targetStatus) => {
      const requester = await createUser('DONOR');
      const donor = await createUser('DONOR');
      const admin = await createUser('ADMIN');
      const { id } = await createConfirmedRequest(requester, donor);

      const response = await request(app)
        .patch(`/api/v1/donation-requests/${id}/status`)
        .set('Authorization', bearerFor(admin))
        .send({ status: targetStatus });

      expect(response.status).toBe(200);
      const updated = response.body.data.request;
      expect(updated.status).toBe(targetStatus);
      expect(updated.donatedByUserId).toBe(donor.id);
      expect(updated.donatedByName).toBe(donor.name);
      expect(updated.requesterId).toBe(requester.id);

      const stored = await readRequest(id);
      expect(stored?.status).toBe(targetStatus);
      expect(stored?.donatedByUserId?.toHexString()).toBe(donor.id);
    },
  );

  it('does not allow an admin to confirm a pending request', async () => {
    const requester = await createUser('DONOR');
    const admin = await createUser('ADMIN');
    const { id } = await createDonationRequest(requester);

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}/confirm`)
      .set('Authorization', bearerFor(admin));

    expect(response.status).toBe(403);
    expectErrorCode(response.body, 'FORBIDDEN');

    const stored = await readRequest(id);
    expect(stored?.status).toBe('pending');
  });

  it('rejects arbitrary invalid status values for admins', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const admin = await createUser('ADMIN');
    const { id } = await createConfirmedRequest(requester, donor);

    for (const invalidStatus of ['pending', 'inprogress', 'invalid', '']) {
      const response = await request(app)
        .patch(`/api/v1/donation-requests/${id}/status`)
        .set('Authorization', bearerFor(admin))
        .send({ status: invalidStatus });
      expect(response.status).toBe(400);
      expectErrorCode(response.body, 'VALIDATION_ERROR');
    }

    const missing = await request(app)
      .patch(`/api/v1/donation-requests/${id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({});
    expect(missing.status).toBe(400);
    expectErrorCode(missing.body, 'VALIDATION_ERROR');

    const injected = await request(app)
      .patch(`/api/v1/donation-requests/${id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'done', donatedByName: 'Fake Donor' });
    expect(injected.status).toBe(400);
    expectErrorCode(injected.body, 'VALIDATION_ERROR');

    expect((await readRequest(id))?.status).toBe('inprogress');
  });

  it('rejects invalid admin transitions', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const admin = await createUser('ADMIN');
    const pending = await createDonationRequest(requester);
    const done = await createDonationRequest(requester, {
      status: 'done',
      donatedByUserId: new ObjectId(donor.id),
      donatedByName: donor.name,
      donatedByEmail: donor.email,
      donatedAt: new Date(),
    });
    const canceled = await createDonationRequest(requester, {
      status: 'canceled',
      donatedByUserId: new ObjectId(donor.id),
      donatedByName: donor.name,
      donatedByEmail: donor.email,
      donatedAt: new Date(),
    });

    const pendingResponse = await request(app)
      .patch(`/api/v1/donation-requests/${pending.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'done' });
    expect(pendingResponse.status).toBe(409);
    expectErrorCode(pendingResponse.body, 'INVALID_STATE_TRANSITION');

    const doneResponse = await request(app)
      .patch(`/api/v1/donation-requests/${done.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'canceled' });
    expect(doneResponse.status).toBe(409);
    expectErrorCode(doneResponse.body, 'INVALID_STATE_TRANSITION');

    const canceledResponse = await request(app)
      .patch(`/api/v1/donation-requests/${canceled.id}/status`)
      .set('Authorization', bearerFor(admin))
      .send({ status: 'done' });
    expect(canceledResponse.status).toBe(409);
    expectErrorCode(canceledResponse.body, 'INVALID_STATE_TRANSITION');

    expect((await readRequest(pending.id))?.status).toBe('pending');
    expect((await readRequest(done.id))?.status).toBe('done');
    expect((await readRequest(canceled.id))?.status).toBe('canceled');
  });

  it('preserves existing admin edit and delete permissions', async () => {
    const requester = await createUser('DONOR');
    const admin = await createUser('ADMIN');
    const { id } = await createDonationRequest(requester);

    const editResponse = await request(app)
      .patch(`/api/v1/donation-requests/${id}`)
      .set('Authorization', bearerFor(admin))
      .send({ recipientName: 'Admin Edited Recipient' });
    expect(editResponse.status).toBe(200);
    expect(editResponse.body.data.request.recipientName).toBe('Admin Edited Recipient');

    const deleteResponse = await request(app)
      .delete(`/api/v1/donation-requests/${id}`)
      .set('Authorization', bearerFor(admin));
    expect(deleteResponse.status).toBe(200);
    expect(await readRequest(id)).toBeNull();
  });
});

describe('Existing donation request CRUD smoke checks', () => {
  it('preserves donor create, own list, public pending list, owner edit, and owner delete', async () => {
    const donor = await createUser('DONOR', 'ACTIVE', {
      name: 'Requester Donor',
      email: 'requester-donor@example.com',
    });

    const createResponse = await request(app)
      .post('/api/v1/donation-requests')
      .set('Authorization', bearerFor(donor))
      .send({
        recipientName: 'Smoke Recipient',
        recipientDistrict: 'Dhaka',
        recipientUpazila: 'Savar',
        hospitalName: 'Smoke Hospital',
        fullAddress: '123 Smoke Road',
        bloodGroup: 'A+',
        donationDate: '2026-12-31',
        donationTime: '10:00',
        requestMessage: 'Smoke test request',
      });
    expect(createResponse.status).toBe(201);
    const id = createResponse.body.data.request.id as string;
    createdRequestIds.push(new ObjectId(id));

    const ownList = await request(app)
      .get('/api/v1/donation-requests')
      .set('Authorization', bearerFor(donor));
    expect(ownList.status).toBe(200);
    expect((ownList.body.data as Array<{ id: string }>).map((item) => item.id)).toContain(id);

    const publicList = await request(app).get('/api/v1/donation-requests/public');
    expect(publicList.status).toBe(200);
    const publicItem = (publicList.body.data as Array<Record<string, unknown>>).find(
      (item) => item.id === id,
    );
    expect(publicItem).toBeDefined();
    expect(publicItem).not.toHaveProperty('requesterEmail');
    expect(publicItem).not.toHaveProperty('donatedByEmail');

    const editResponse = await request(app)
      .patch(`/api/v1/donation-requests/${id}`)
      .set('Authorization', bearerFor(donor))
      .send({ recipientName: 'Updated Recipient' });
    expect(editResponse.status).toBe(200);
    expect(editResponse.body.data.request.recipientName).toBe('Updated Recipient');

    const deleteResponse = await request(app)
      .delete(`/api/v1/donation-requests/${id}`)
      .set('Authorization', bearerFor(donor));
    expect(deleteResponse.status).toBe(200);
    expect(await readRequest(id)).toBeNull();
  });
});

describe('Concurrency safety', () => {
  it('allows only one of two concurrent donors to confirm the same pending request', async () => {
    const requester = await createUser('DONOR');
    const donorOne = await createUser('DONOR', 'ACTIVE', {
      name: 'Donor One',
      email: 'donor-one@example.com',
    });
    const donorTwo = await createUser('DONOR', 'ACTIVE', {
      name: 'Donor Two',
      email: 'donor-two@example.com',
    });
    const { id } = await createDonationRequest(requester);

    const [first, second] = await Promise.all([
      request(app)
        .patch(`/api/v1/donation-requests/${id}/confirm`)
        .set('Authorization', bearerFor(donorOne)),
      request(app)
        .patch(`/api/v1/donation-requests/${id}/confirm`)
        .set('Authorization', bearerFor(donorTwo)),
    ]);

    const statuses = [first.status, second.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const conflict = first.status === 409 ? first : second;
    expectErrorCode(conflict.body, 'INVALID_STATE_TRANSITION');

    const success = first.status === 200 ? first : second;
    const winnerId = success.body.data.request.donatedByUserId as string;
    expect([donorOne.id, donorTwo.id]).toContain(winnerId);

    const stored = await readRequest(id);
    expect(stored?.status).toBe('inprogress');
    expect(stored?.donatedByUserId?.toHexString()).toBe(winnerId);
    if (winnerId === donorOne.id) {
      expect(stored?.donatedByName).toBe(donorOne.name);
      expect(stored?.donatedByEmail).toBe(donorOne.email);
    } else {
      expect(stored?.donatedByName).toBe(donorTwo.name);
      expect(stored?.donatedByEmail).toBe(donorTwo.email);
    }
  });

  it('allows only one concurrent final status update and keeps a valid terminal status', async () => {
    const requester = await createUser('DONOR');
    const donor = await createUser('DONOR');
    const volunteer = await createUser('VOLUNTEER');
    const { id } = await createConfirmedRequest(requester, donor);

    const [donorResponse, volunteerResponse] = await Promise.all([
      request(app)
        .patch(`/api/v1/donation-requests/${id}/status`)
        .set('Authorization', bearerFor(donor))
        .send({ status: 'done' }),
      request(app)
        .patch(`/api/v1/donation-requests/${id}/status`)
        .set('Authorization', bearerFor(volunteer))
        .send({ status: 'canceled' }),
    ]);

    const statuses = [donorResponse.status, volunteerResponse.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const conflict = donorResponse.status === 409 ? donorResponse : volunteerResponse;
    expectErrorCode(conflict.body, 'INVALID_STATE_TRANSITION');

    const stored = await readRequest(id);
    expect(['done', 'canceled']).toContain(stored?.status);
    expect(stored?.donatedByUserId?.toHexString()).toBe(donor.id);
  });
});

describe('Location validation in profile and donation request APIs', () => {
  it('rejects mismatched recipient district/upazila on donation request create', async () => {
    const donor = await createUser('DONOR');

    const response = await request(app)
      .post('/api/v1/donation-requests')
      .set('Authorization', bearerFor(donor))
      .send({
        recipientName: 'Location Recipient',
        recipientDistrict: 'Dhaka',
        recipientUpazila: 'Dhanmondi',
        hospitalName: 'Location Hospital',
        fullAddress: '123 Location Road',
        bloodGroup: 'O+',
        donationDate: '2026-12-31',
        donationTime: '10:00',
        requestMessage: 'Need blood',
      });

    expect(response.status).toBe(400);
    expectErrorCode(response.body, 'VALIDATION_ERROR');
    expect(
      await db.collection('donationRequests').countDocuments({
        requesterId: new ObjectId(donor.id),
      }),
    ).toBe(0);
  });

  it('validates the merged location pair on partial donation request updates', async () => {
    const donor = await createUser('DONOR');
    const { id } = await createDonationRequest(donor, {
      recipientDistrict: 'Dhaka',
      recipientUpazila: 'Savar',
    });

    const mismatch = await request(app)
      .patch(`/api/v1/donation-requests/${id}`)
      .set('Authorization', bearerFor(donor))
      .send({ recipientDistrict: 'Cumilla' });

    expect(mismatch.status).toBe(400);
    expectErrorCode(mismatch.body, 'VALIDATION_ERROR');
    const unchanged = await readRequest(id);
    expect(unchanged?.recipientDistrict).toBe('Dhaka');
    expect(unchanged?.recipientUpazila).toBe('Savar');

    const valid = await request(app)
      .patch(`/api/v1/donation-requests/${id}`)
      .set('Authorization', bearerFor(donor))
      .send({ recipientDistrict: 'Cumilla', recipientUpazila: 'Debidwar' });

    expect(valid.status).toBe(200);
    const updated = await readRequest(id);
    expect(updated?.recipientDistrict).toBe('Cumilla');
    expect(updated?.recipientUpazila).toBe('Debidwar');
  });

  it('allows unrelated updates to a legacy donation request with an invalid location pair', async () => {
    const donor = await createUser('DONOR');
    const { id } = await createDonationRequest(donor, {
      recipientDistrict: 'Dhaka',
      recipientUpazila: 'Dhanmondi',
    });

    const response = await request(app)
      .patch(`/api/v1/donation-requests/${id}`)
      .set('Authorization', bearerFor(donor))
      .send({ recipientName: 'Updated Legacy Recipient' });

    expect(response.status).toBe(200);
    const stored = await readRequest(id);
    expect(stored?.recipientName).toBe('Updated Legacy Recipient');
    expect(stored?.recipientDistrict).toBe('Dhaka');
    expect(stored?.recipientUpazila).toBe('Dhanmondi');
  });

  it('validates merged profile location updates and allows legacy unrelated profile updates', async () => {
    const user = await createUser('DONOR');

    const mismatch = await request(app)
      .put('/api/v1/me/profile')
      .set('Authorization', bearerFor(user))
      .send({ district: 'Cumilla' });

    expect(mismatch.status).toBe(400);
    expectErrorCode(mismatch.body, 'VALIDATION_ERROR');

    const valid = await request(app)
      .put('/api/v1/me/profile')
      .set('Authorization', bearerFor(user))
      .send({ district: 'Cumilla', upazila: 'Debidwar' });

    expect(valid.status).toBe(200);
    expect(valid.body.data.user.district).toBe('Cumilla');
    expect(valid.body.data.user.upazila).toBe('Debidwar');

    const legacy = await createUser('DONOR');
    await db.collection('user').updateOne(
      { _id: new ObjectId(legacy.id) },
      { $set: { upazila: 'Dhanmondi' } },
    );

    const unrelatedUpdate = await request(app)
      .put('/api/v1/me/profile')
      .set('Authorization', bearerFor(legacy))
      .send({ name: 'Legacy Name Updated' });

    expect(unrelatedUpdate.status).toBe(200);
    expect(unrelatedUpdate.body.data.user.name).toBe('Legacy Name Updated');

    const invalidLocationUpdate = await request(app)
      .put('/api/v1/me/profile')
      .set('Authorization', bearerFor(legacy))
      .send({ district: 'Cumilla' });

    expect(invalidLocationUpdate.status).toBe(400);
    expectErrorCode(invalidLocationUpdate.body, 'VALIDATION_ERROR');
  });
});
