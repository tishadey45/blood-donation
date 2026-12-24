import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../../lib/http-error.js';
import { sendList, sendSuccess } from '../../lib/response.js';
import {
  listUsersForAdmin,
  updateUserRoleByAdmin,
  updateUserStatusByAdmin,
} from './admin-user.service.js';
import type {
  AdminUserIdParams,
  AdminUserListQuery,
  AdminUserRoleUpdateInput,
  AdminUserStatusUpdateInput,
} from './admin-user.validation.js';

function requireAuth(req: Request) {
  if (!req.auth) {
    throw HttpError.unauthenticated();
  }
  return req.auth;
}

export async function listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const actor = requireAuth(req);
    const { items, meta } = await listUsersForAdmin(
      actor,
      req.validatedQuery as AdminUserListQuery,
    );
    sendList(res, items, meta);
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const actor = requireAuth(req);
    const params = req.validatedParams as AdminUserIdParams;
    const user = await updateUserStatusByAdmin(
      actor,
      params.id,
      req.body as AdminUserStatusUpdateInput,
    );
    sendSuccess(res, { user });
  } catch (error) {
    next(error);
  }
}

export async function updateRole(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const actor = requireAuth(req);
    const params = req.validatedParams as AdminUserIdParams;
    const user = await updateUserRoleByAdmin(
      actor,
      params.id,
      req.body as AdminUserRoleUpdateInput,
    );
    sendSuccess(res, { user });
  } catch (error) {
    next(error);
  }
}
