import { ACCOUNT_STATUSES, ROLES, type AccountStatus, type UserRole } from '../../auth/types.js';
import type { AdminUserDocument, AdminUserResponse } from './admin-user.types.js';

function normalizeRole(role: string | null | undefined): UserRole {
  return (ROLES as readonly string[]).includes(role ?? '') ? (role as UserRole) : 'DONOR';
}

function normalizeStatus(status: string | null | undefined): AccountStatus {
  return (ACCOUNT_STATUSES as readonly string[]).includes(status ?? '')
    ? (status as AccountStatus)
    : 'ACTIVE';
}

export function toAdminUserResponse(doc: AdminUserDocument): AdminUserResponse {
  return {
    id: doc._id.toHexString(),
    name: doc.name ?? '',
    email: doc.email ?? '',
    avatar: doc.image ?? null,
    role: normalizeRole(doc.role),
    status: normalizeStatus(doc.status),
  };
}
