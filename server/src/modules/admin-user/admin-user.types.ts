import type { ObjectId } from 'mongodb';
import type { AccountStatus, UserRole } from '../../auth/types.js';

export const ASSIGNABLE_USER_ROLES = ['VOLUNTEER', 'ADMIN'] as const;
export type AssignableUserRole = (typeof ASSIGNABLE_USER_ROLES)[number];

export interface AdminUserDocument {
  _id: ObjectId;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
  status?: string | null;
  createdAt?: Date | null;
}

export interface AdminUserResponse {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: UserRole;
  status: AccountStatus;
}
