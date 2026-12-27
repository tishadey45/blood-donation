import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../../lib/http-error.js';
import type { PaginationQuery } from '../../lib/pagination.js';
import { sendList, sendSuccess } from '../../lib/response.js';
import {
  createFundingForUser,
  getFundingSummary,
  listSuccessfulFunding,
  processSslCommerzIpn,
  verifyFundingForUser,
} from './funding.service.js';
import type {
  CreateFundingInput,
  SslCommerzIpnInput,
  VerifyFundingInput,
} from './funding.validation.js';

function requireAuth(req: Request) {
  if (!req.auth) {
    throw HttpError.unauthenticated();
  }
  return req.auth;
}

export async function listFunds(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    requireAuth(req);
    const { items, meta } = await listSuccessfulFunding(
      req.validatedQuery as PaginationQuery,
    );
    sendList(res, items, meta);
  } catch (error) {
    next(error);
  }
}

export async function getSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    requireAuth(req);
    const summary = await getFundingSummary();
    sendSuccess(res, summary);
  } catch (error) {
    next(error);
  }
}

export async function createFunding(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = requireAuth(req);
    const result = await createFundingForUser(user, req.body as CreateFundingInput);
    sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
}

export async function verifyFunding(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = requireAuth(req);
    const result = await verifyFundingForUser(user, req.body as VerifyFundingInput);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}

export async function handleSslCommerzIpn(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await processSslCommerzIpn(req.body as SslCommerzIpnInput);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}
