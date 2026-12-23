import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../auth/jwt.js';
import { findUserById } from '../auth/session.js';
import { HttpError } from '../lib/http-error.js';

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.get('authorization');
    const match = header ? BEARER_PATTERN.exec(header.trim()) : null;
    if (!match) {
      throw HttpError.unauthenticated();
    }

    const userId = await verifyAccessToken(match[1]);
    const user = await findUserById(userId);
    if (!user) {
      throw HttpError.unauthenticated('Invalid or expired token');
    }

    if (user.status === 'BLOCKED') {
      throw HttpError.forbidden('Account is blocked');
    }

    req.auth = user;
    next();
  } catch (error) {
    next(error);
  }
}
