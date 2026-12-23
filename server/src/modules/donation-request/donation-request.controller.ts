import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../../lib/http-error.js';
import { sendList, sendSuccess } from '../../lib/response.js';
import {
  confirmDonationRequestForUser,
  createDonationRequest,
  deleteDonationRequestForUser,
  getDonationRequest,
  listDonationRequestsForUser,
  listPublicPendingDonationRequests,
  updateDonationRequestForUser,
  updateDonationRequestStatusForUser,
} from './donation-request.service.js';
import type {
  CreateDonationRequestInput,
  DonationRequestIdParams,
  ListDonationRequestsQuery,
  PublicDonationRequestsQuery,
  UpdateDonationRequestInput,
  UpdateDonationRequestStatusInput,
} from './donation-request.validation.js';

function requireAuth(req: Request) {
  if (!req.auth) {
    throw HttpError.unauthenticated();
  }
  return req.auth;
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = requireAuth(req);
    const request = await createDonationRequest(user, req.body as CreateDonationRequestInput);
    sendSuccess(res, { request }, 201);
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = requireAuth(req);
    const { items, meta } = await listDonationRequestsForUser(
      user,
      req.validatedQuery as ListDonationRequestsQuery,
    );
    sendList(res, items, meta);
  } catch (error) {
    next(error);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = requireAuth(req);
    const params = req.validatedParams as DonationRequestIdParams;
    const request = await getDonationRequest(user, params.id);
    sendSuccess(res, { request });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = requireAuth(req);
    const params = req.validatedParams as DonationRequestIdParams;
    const request = await updateDonationRequestForUser(
      user,
      params.id,
      req.body as UpdateDonationRequestInput,
    );
    sendSuccess(res, { request });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = requireAuth(req);
    const params = req.validatedParams as DonationRequestIdParams;
    const result = await deleteDonationRequestForUser(user, params.id);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}

export async function confirm(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = requireAuth(req);
    const params = req.validatedParams as DonationRequestIdParams;
    const request = await confirmDonationRequestForUser(user, params.id);
    sendSuccess(res, { request });
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = requireAuth(req);
    const params = req.validatedParams as DonationRequestIdParams;
    const request = await updateDonationRequestStatusForUser(
      user,
      params.id,
      req.body as UpdateDonationRequestStatusInput,
    );
    sendSuccess(res, { request });
  } catch (error) {
    next(error);
  }
}

export async function listPublic(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { items, meta } = await listPublicPendingDonationRequests(
      req.validatedQuery as PublicDonationRequestsQuery,
    );
    sendList(res, items, meta);
  } catch (error) {
    next(error);
  }
}
