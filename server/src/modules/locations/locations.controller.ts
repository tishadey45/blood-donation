import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../lib/response.js';
import { getLocations } from './locations.service.js';

export function listLocations(_req: Request, res: Response, next: NextFunction): void {
  try {
    sendSuccess(res, getLocations());
  } catch (error) {
    next(error);
  }
}
