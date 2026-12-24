import type { ClientSession, ObjectId } from 'mongodb';
import type { AuthUser } from '../../auth/types.js';
import { toObjectId } from '../../auth/session.js';
import { HttpError } from '../../lib/http-error.js';
import { resolvePagination } from '../../lib/pagination.js';
import { toAdminUserResponse } from './admin-user.presenter.js';
import {
  countActiveAdmins,
  countAdminUsers,
  findAdminUserById,
  listAdminUsers,
  updateAdminUserRole,
  updateAdminUserStatus,
  withAdminManagementTransaction,
} from './admin-user.repository.js';
import type { AdminUserDocument, AdminUserResponse } from './admin-user.types.js';
import type {
  AdminUserListQuery,
  AdminUserRoleUpdateInput,
  AdminUserStatusUpdateInput,
} from './admin-user.validation.js';

function requireUserId(user: AuthUser): ObjectId {
  const objectId = toObjectId(user.id);
  if (!objectId) {
    throw HttpError.unauthenticated('Invalid user identity');
  }
  return objectId;
}

function requireTargetId(id: string): ObjectId {
  const objectId = toObjectId(id);
  if (!objectId) {
    throw HttpError.badRequest('Invalid user id');
  }
  return objectId;
}

async function requireActiveAdmin(
  actorId: ObjectId,
  session: ClientSession,
): Promise<AdminUserDocument> {
  const actor = await findAdminUserById(actorId, session);
  if (!actor || actor.role !== 'ADMIN' || actor.status !== 'ACTIVE') {
    throw HttpError.forbidden('Active admin account is required');
  }
  return actor;
}

export async function listUsersForAdmin(
  actor: AuthUser,
  query: AdminUserListQuery,
): Promise<{ items: AdminUserResponse[]; meta: { page: number; pageSize: number; total: number } }> {
  if (actor.role !== 'ADMIN') {
    throw HttpError.forbidden();
  }

  const filter = { status: query.status };
  const total = await countAdminUsers(filter);
  const pagination = resolvePagination({ page: query.page, pageSize: query.pageSize }, total);
  const users = await listAdminUsers(filter, {
    skip: pagination.skip,
    limit: pagination.limit,
  });

  return {
    items: users.map(toAdminUserResponse),
    meta: pagination.meta,
  };
}

export async function updateUserStatusByAdmin(
  actor: AuthUser,
  targetId: string,
  input: AdminUserStatusUpdateInput,
): Promise<AdminUserResponse> {
  if (actor.role !== 'ADMIN') {
    throw HttpError.forbidden();
  }

  const actorId = requireUserId(actor);
  const targetObjectId = requireTargetId(targetId);

  return withAdminManagementTransaction(async (session) => {
    await requireActiveAdmin(actorId, session);

    const target = await findAdminUserById(targetObjectId, session);
    if (!target) {
      throw HttpError.notFound('User not found');
    }

    if (target._id.equals(actorId) && input.status === 'BLOCKED') {
      throw HttpError.conflict('CONFLICT', 'You cannot block your own account');
    }

    if (target.status === input.status) {
      return toAdminUserResponse(target);
    }

    if (input.status === 'BLOCKED' && target.role === 'ADMIN' && target.status === 'ACTIVE') {
      const activeAdminCount = await countActiveAdmins(session);
      if (activeAdminCount <= 1) {
        throw HttpError.conflict('CONFLICT', 'Cannot block the last active admin');
      }
    }

    const updated = await updateAdminUserStatus(targetObjectId, input.status, session);
    if (!updated) {
      throw HttpError.notFound('User not found');
    }

    return toAdminUserResponse(updated);
  });
}

export async function updateUserRoleByAdmin(
  actor: AuthUser,
  targetId: string,
  input: AdminUserRoleUpdateInput,
): Promise<AdminUserResponse> {
  if (actor.role !== 'ADMIN') {
    throw HttpError.forbidden();
  }

  const actorId = requireUserId(actor);
  const targetObjectId = requireTargetId(targetId);

  return withAdminManagementTransaction(async (session) => {
    await requireActiveAdmin(actorId, session);

    const target = await findAdminUserById(targetObjectId, session);
    if (!target) {
      throw HttpError.notFound('User not found');
    }

    if (target._id.equals(actorId) && input.role !== 'ADMIN') {
      throw HttpError.conflict('CONFLICT', 'You cannot demote your own admin account');
    }

    if (target.role === input.role) {
      return toAdminUserResponse(target);
    }

    if (
      target.role === 'ADMIN' &&
      input.role === 'VOLUNTEER' &&
      target.status === 'ACTIVE'
    ) {
      const activeAdminCount = await countActiveAdmins(session);
      if (activeAdminCount <= 1) {
        throw HttpError.conflict('CONFLICT', 'Cannot demote the last active admin');
      }
    }

    const updated = await updateAdminUserRole(targetObjectId, input.role, session);
    if (!updated) {
      throw HttpError.notFound('User not found');
    }

    return toAdminUserResponse(updated);
  });
}
