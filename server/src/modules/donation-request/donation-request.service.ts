import type { ObjectId } from 'mongodb';
import type { AuthUser } from '../../auth/types.js';
import { toObjectId } from '../../auth/session.js';
import { HttpError } from '../../lib/http-error.js';
import { isValidDistrict, isValidDistrictUpazila } from '../../lib/locations.js';
import { resolvePagination } from '../../lib/pagination.js';
import {
  confirmDonationRequest,
  countDonationRequests,
  deleteDonationRequest,
  findDonationRequestById,
  insertDonationRequest,
  listDonationRequests,
  listPublicPendingRequests,
  updateDonationRequest,
  updateDonationRequestStatus,
} from './donation-request.repository.js';
import {
  toDonationRequestResponse,
  toPublicDonationRequestResponse,
} from './donation-request.presenter.js';
import type {
  DonationRequestResponse,
  NewDonationRequestDocument,
  PublicDonationRequestResponse,
} from './donation-request.types.js';
import type {
  CreateDonationRequestInput,
  ListDonationRequestsQuery,
  PublicDonationRequestsQuery,
  UpdateDonationRequestInput,
  UpdateDonationRequestStatusInput,
} from './donation-request.validation.js';

function requireUserId(user: AuthUser): ObjectId {
  const objectId = toObjectId(user.id);
  if (!objectId) {
    throw HttpError.unauthenticated('Invalid user identity');
  }
  return objectId;
}

function requireRequestId(id: string): ObjectId {
  const objectId = toObjectId(id);
  if (!objectId) {
    throw HttpError.badRequest('Invalid donation request id');
  }
  return objectId;
}

export async function createDonationRequest(
  user: AuthUser,
  input: CreateDonationRequestInput,
): Promise<DonationRequestResponse> {
  if (user.role !== 'DONOR') {
    throw HttpError.forbidden('Only donors can create donation requests');
  }

  if (!isValidDistrict(input.recipientDistrict)) {
    throw HttpError.badRequest('recipientDistrict must be a valid Bangladesh district');
  }
  if (!isValidDistrictUpazila(input.recipientDistrict, input.recipientUpazila)) {
    throw HttpError.badRequest('recipientUpazila must belong to the selected district');
  }

  const requesterId = requireUserId(user);
  const now = new Date();
  const document: NewDonationRequestDocument = {
    requesterId,
    requesterName: user.name,
    requesterEmail: user.email,
    recipientName: input.recipientName,
    recipientDistrict: input.recipientDistrict,
    recipientUpazila: input.recipientUpazila,
    hospitalName: input.hospitalName,
    fullAddress: input.fullAddress,
    bloodGroup: input.bloodGroup,
    donationDate: input.donationDate,
    donationTime: input.donationTime,
    requestMessage: input.requestMessage,
    status: 'pending',
    donatedByUserId: null,
    donatedByName: null,
    donatedByEmail: null,
    donatedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  const created = await insertDonationRequest(document);
  return toDonationRequestResponse(created);
}

export async function listDonationRequestsForUser(
  user: AuthUser,
  query: ListDonationRequestsQuery,
): Promise<{ items: DonationRequestResponse[]; meta: { page: number; pageSize: number; total: number } }> {
  let requesterId: ObjectId | undefined;

  if (user.role === 'DONOR') {
    requesterId = requireUserId(user);
  } else if (user.role !== 'ADMIN' && user.role !== 'VOLUNTEER') {
    throw HttpError.forbidden();
  }

  const filter = { requesterId, status: query.status };
  const total = await countDonationRequests(filter);
  const pagination = resolvePagination({ page: query.page, pageSize: query.pageSize }, total);
  const { items } = await listDonationRequests(filter, {
    skip: pagination.skip,
    limit: pagination.limit,
  });

  return {
    items: items.map(toDonationRequestResponse),
    meta: pagination.meta,
  };
}

export async function getDonationRequest(user: AuthUser, id: string): Promise<DonationRequestResponse> {
  if (!user.role) {
    throw HttpError.forbidden();
  }

  const objectId = requireRequestId(id);
  const doc = await findDonationRequestById(objectId);
  if (!doc) {
    throw HttpError.notFound('Donation request not found');
  }

  return toDonationRequestResponse(doc);
}

export async function updateDonationRequestForUser(
  user: AuthUser,
  id: string,
  input: UpdateDonationRequestInput,
): Promise<DonationRequestResponse> {
  if (user.role === 'VOLUNTEER') {
    throw HttpError.forbidden('Volunteers cannot edit donation requests');
  }
  if (user.role !== 'DONOR' && user.role !== 'ADMIN') {
    throw HttpError.forbidden();
  }

  const objectId = requireRequestId(id);
  const requesterId = user.role === 'DONOR' ? requireUserId(user) : undefined;

  if (input.recipientDistrict !== undefined || input.recipientUpazila !== undefined) {
    const existing = await findDonationRequestById(objectId);
    if (!existing) {
      throw HttpError.notFound('Donation request not found');
    }
    if (requesterId && !existing.requesterId.equals(requesterId)) {
      throw HttpError.notFound('Donation request not found');
    }

    const nextDistrict = input.recipientDistrict ?? existing.recipientDistrict;
    const nextUpazila = input.recipientUpazila ?? existing.recipientUpazila;

    if (!isValidDistrict(nextDistrict)) {
      throw HttpError.badRequest('recipientDistrict must be a valid Bangladesh district');
    }
    if (!isValidDistrictUpazila(nextDistrict, nextUpazila)) {
      throw HttpError.badRequest('recipientUpazila must belong to the selected district');
    }
  }

  const updates: Record<string, unknown> = {};
  if (input.recipientName !== undefined) updates.recipientName = input.recipientName;
  if (input.recipientDistrict !== undefined) updates.recipientDistrict = input.recipientDistrict;
  if (input.recipientUpazila !== undefined) updates.recipientUpazila = input.recipientUpazila;
  if (input.hospitalName !== undefined) updates.hospitalName = input.hospitalName;
  if (input.fullAddress !== undefined) updates.fullAddress = input.fullAddress;
  if (input.bloodGroup !== undefined) updates.bloodGroup = input.bloodGroup;
  if (input.donationDate !== undefined) updates.donationDate = input.donationDate;
  if (input.donationTime !== undefined) updates.donationTime = input.donationTime;
  if (input.requestMessage !== undefined) updates.requestMessage = input.requestMessage;

  const updated = await updateDonationRequest(objectId, updates, requesterId);
  if (!updated) {
    throw HttpError.notFound('Donation request not found');
  }

  return toDonationRequestResponse(updated);
}

export async function deleteDonationRequestForUser(user: AuthUser, id: string): Promise<{ id: string }> {
  if (user.role === 'VOLUNTEER') {
    throw HttpError.forbidden('Volunteers cannot delete donation requests');
  }
  if (user.role !== 'DONOR' && user.role !== 'ADMIN') {
    throw HttpError.forbidden();
  }

  const objectId = requireRequestId(id);
  const requesterId = user.role === 'DONOR' ? requireUserId(user) : undefined;
  const deleted = await deleteDonationRequest(objectId, requesterId);
  if (!deleted) {
    throw HttpError.notFound('Donation request not found');
  }

  return { id: objectId.toHexString() };
}

export async function listPublicPendingDonationRequests(
  query: PublicDonationRequestsQuery,
): Promise<{ items: PublicDonationRequestResponse[]; meta: { page: number; pageSize: number; total: number } }> {
  const total = await countDonationRequests({ status: 'pending' });
  const pagination = resolvePagination({ page: query.page, pageSize: query.pageSize }, total);
  const { items } = await listPublicPendingRequests({
    skip: pagination.skip,
    limit: pagination.limit,
  });

  return {
    items: items.map(toPublicDonationRequestResponse),
    meta: pagination.meta,
  };
}

export async function confirmDonationRequestForUser(
  user: AuthUser,
  id: string,
): Promise<DonationRequestResponse> {
  if (user.role !== 'DONOR') {
    throw HttpError.forbidden('Only donors can confirm donation requests');
  }

  const donorId = requireUserId(user);
  const objectId = requireRequestId(id);
  const now = new Date();

  const updated = await confirmDonationRequest(
    objectId,
    { id: donorId, name: user.name, email: user.email },
    now,
  );
  if (updated) {
    return toDonationRequestResponse(updated);
  }

  const existing = await findDonationRequestById(objectId);
  if (!existing) {
    throw HttpError.notFound('Donation request not found');
  }

  throw HttpError.conflict(
    'INVALID_STATE_TRANSITION',
    'Only pending donation requests can be confirmed',
  );
}

export async function updateDonationRequestStatusForUser(
  user: AuthUser,
  id: string,
  input: UpdateDonationRequestStatusInput,
): Promise<DonationRequestResponse> {
  if (user.role !== 'DONOR' && user.role !== 'VOLUNTEER' && user.role !== 'ADMIN') {
    throw HttpError.forbidden();
  }

  const objectId = requireRequestId(id);
  const donorId = user.role === 'DONOR' ? requireUserId(user) : undefined;

  const updated = await updateDonationRequestStatus(objectId, input.status, donorId);
  if (updated) {
    return toDonationRequestResponse(updated);
  }

  const existing = await findDonationRequestById(objectId);
  if (!existing) {
    throw HttpError.notFound('Donation request not found');
  }

  if (existing.status !== 'inprogress') {
    throw HttpError.conflict(
      'INVALID_STATE_TRANSITION',
      'Only inprogress donation requests can be updated',
    );
  }

  if (user.role === 'DONOR') {
    throw HttpError.notFound('Donation request not found');
  }

  throw HttpError.conflict(
    'INVALID_STATE_TRANSITION',
    'Only inprogress donation requests can be updated',
  );
}
