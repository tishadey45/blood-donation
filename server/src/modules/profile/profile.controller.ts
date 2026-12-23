import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../../lib/http-error.js';
import { sendSuccess } from '../../lib/response.js';
import type { ProfileUpdateInput } from './profile.validation.js';
import { getCurrentUser, updateProfile } from './profile.service.js';

export function getMe(req: Request, res: Response, next: NextFunction): void {
  try {
    if (!req.auth) {
      throw HttpError.unauthenticated();
    }
    sendSuccess(res, { user: getCurrentUser(req.auth) });
  } catch (error) {
    next(error);
  }
}

export async function updateMyProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.auth) {
      throw HttpError.unauthenticated();
    }
    const user = await updateProfile(req.auth.id, req.body as ProfileUpdateInput);
    sendSuccess(res, { user });
  } catch (error) {
    next(error);
  }
}
