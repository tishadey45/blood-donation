import { z } from 'zod';
import { ACCOUNT_STATUSES } from '../../auth/types.js';
import { paginationQuerySchema } from '../../lib/pagination.js';
import { ASSIGNABLE_USER_ROLES } from './admin-user.types.js';

export const adminUserListQuerySchema = paginationQuerySchema
  .extend({
    status: z.enum(ACCOUNT_STATUSES, { error: 'status must be either ACTIVE or BLOCKED' }).optional(),
  })
  .strict();

export const adminUserIdParamSchema = z
  .object({
    id: z
      .string({ error: 'id must be a string' })
      .regex(/^[a-fA-F0-9]{24}$/, 'id must be a valid 24-character ObjectId'),
  })
  .strict();

export const adminUserStatusUpdateSchema = z
  .object({
    status: z.enum(ACCOUNT_STATUSES, { error: 'status must be either ACTIVE or BLOCKED' }),
  })
  .strict();

export const adminUserRoleUpdateSchema = z
  .object({
    role: z.enum(ASSIGNABLE_USER_ROLES, { error: 'role must be either VOLUNTEER or ADMIN' }),
  })
  .strict();

export type AdminUserListQuery = z.infer<typeof adminUserListQuerySchema>;
export type AdminUserIdParams = z.infer<typeof adminUserIdParamSchema>;
export type AdminUserStatusUpdateInput = z.infer<typeof adminUserStatusUpdateSchema>;
export type AdminUserRoleUpdateInput = z.infer<typeof adminUserRoleUpdateSchema>;
