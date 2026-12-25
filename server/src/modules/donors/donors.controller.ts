import type { NextFunction, Request, Response } from 'express';
import { sendList } from '../../lib/response.js';
import { searchPublicDonors } from './donors.service.js';
import type { DonorSearchQuery } from './donors.validation.js';

export async function searchDonors(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { items, meta } = await searchPublicDonors(
      req.validatedQuery as DonorSearchQuery,
    );
    sendList(res, items, meta);
  } catch (error) {
    next(error);
  }
}
