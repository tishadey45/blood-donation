import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../../lib/http-error.js';
import { sendSuccess } from '../../lib/response.js';
import { getDashboardStats } from './dashboard.service.js';

export async function getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.auth) {
      throw HttpError.unauthenticated();
    }

    const stats = await getDashboardStats();
    sendSuccess(res, stats);
  } catch (error) {
    next(error);
  }
}
