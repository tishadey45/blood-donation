import { MongoServerError, type ClientSession, type ObjectId } from 'mongodb';
import { client, db } from '../../config/db.js';
import type { AccountStatus, UserRole } from '../../auth/types.js';
import type { AdminUserDocument } from './admin-user.types.js';

const USER_COLLECTION = 'user';
const GUARD_COLLECTION = 'coordinationLocks';
const GUARD_ID = 'admin-user-management-guard';

const ADMIN_USER_PROJECTION = {
  _id: 1,
  name: 1,
  email: 1,
  image: 1,
  role: 1,
  status: 1,
  createdAt: 1,
} as const;

interface AdminUserListFilter {
  status?: AccountStatus;
}

interface AdminGuardDocument {
  _id: string;
  version: number;
  updatedAt: Date;
}

export async function ensureAdminGuardDocument(): Promise<void> {
  try {
    await db.collection<AdminGuardDocument>(GUARD_COLLECTION).updateOne(
      { _id: GUARD_ID },
      { $setOnInsert: { version: 0, updatedAt: new Date(0) } },
      { upsert: true },
    );
  } catch (error) {
    if (!(error instanceof MongoServerError && error.code === 11000)) {
      throw error;
    }
  }
}

export async function withAdminManagementTransaction<T>(
  operation: (session: ClientSession) => Promise<T>,
): Promise<T> {
  await ensureAdminGuardDocument();

  const session = client.startSession();
  try {
    let result: T | undefined;

    await session.withTransaction(
      async () => {
        const guard = await db
          .collection<AdminGuardDocument>(GUARD_COLLECTION)
          .findOneAndUpdate(
            { _id: GUARD_ID },
            { $inc: { version: 1 }, $set: { updatedAt: new Date() } },
            { session, returnDocument: 'after' },
          );

        if (!guard) {
          throw new Error('Admin guard document is missing');
        }

        result = await operation(session);
      },
      {
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
      },
    );

    return result as T;
  } finally {
    await session.endSession();
  }
}

export async function listAdminUsers(
  filter: AdminUserListFilter,
  pagination: { skip: number; limit: number },
): Promise<AdminUserDocument[]> {
  const query: Record<string, unknown> = {};
  if (filter.status) {
    query.status = filter.status;
  }

  return db
    .collection<AdminUserDocument>(USER_COLLECTION)
    .find(query, { projection: ADMIN_USER_PROJECTION })
    .sort({ createdAt: -1, _id: -1 })
    .skip(pagination.skip)
    .limit(pagination.limit)
    .toArray();
}

export async function countAdminUsers(filter: AdminUserListFilter): Promise<number> {
  const query: Record<string, unknown> = {};
  if (filter.status) {
    query.status = filter.status;
  }

  return db.collection<AdminUserDocument>(USER_COLLECTION).countDocuments(query);
}

export async function findAdminUserById(
  id: ObjectId,
  session?: ClientSession,
): Promise<AdminUserDocument | null> {
  return db
    .collection<AdminUserDocument>(USER_COLLECTION)
    .findOne(
      { _id: id },
      { projection: ADMIN_USER_PROJECTION, ...(session ? { session } : {}) },
    );
}

export async function countActiveAdmins(session?: ClientSession): Promise<number> {
  return db
    .collection<AdminUserDocument>(USER_COLLECTION)
    .countDocuments(
      { role: 'ADMIN', status: 'ACTIVE' },
      session ? { session } : {},
    );
}

export async function updateAdminUserStatus(
  id: ObjectId,
  status: AccountStatus,
  session: ClientSession,
): Promise<AdminUserDocument | null> {
  return db
    .collection<AdminUserDocument>(USER_COLLECTION)
    .findOneAndUpdate(
      { _id: id },
      { $set: { status, updatedAt: new Date() } },
      { returnDocument: 'after', projection: ADMIN_USER_PROJECTION, session },
    );
}

export async function updateAdminUserRole(
  id: ObjectId,
  role: UserRole,
  session: ClientSession,
): Promise<AdminUserDocument | null> {
  return db
    .collection<AdminUserDocument>(USER_COLLECTION)
    .findOneAndUpdate(
      { _id: id },
      { $set: { role, updatedAt: new Date() } },
      { returnDocument: 'after', projection: ADMIN_USER_PROJECTION, session },
    );
}
