import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../lib/response.js';
import { registerUser } from './auth.service.js';
import type { RegisterInput } from './auth.validation.js';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await registerUser(req.body as RegisterInput);
    sendSuccess(res, { user }, 201);
  } catch (error) {
    next(error);
  }
}
