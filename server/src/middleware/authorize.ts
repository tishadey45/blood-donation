import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '../auth/types.js';
import { HttpError } from '../lib/http-error.js';

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(HttpError.unauthenticated());
      return;
    }

    if (!roles.includes(req.auth.role)) {
      next(HttpError.forbidden());
      return;
    }

    next();
  };
}
