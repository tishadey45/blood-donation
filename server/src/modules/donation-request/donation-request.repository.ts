import type { ObjectId } from 'mongodb';
import { db } from '../../config/db.js';
import type {
  DonationRequestDocument,
  DonationRequestStatus,
  NewDonationRequestDocument,
} from './donation-request.types.js';

const COLLECTION = 'donationRequests';

interface ListFilter {
  requesterId?: ObjectId;
  status?: DonationRequestStatus;
}

export async function insertDonationRequest(
  document: NewDonationRequestDocument,
): Promise<DonationRequestDocument> {
  const result = await db
    .collection<NewDonationRequestDocument>(COLLECTION)
    .insertOne(document);
  const created = await db
    .collection<DonationRequestDocument>(COLLECTION)
    .findOne({ _id: result.insertedId });
  if (!created) {
    throw new Error('Created donation request could not be loaded');
  }
  return created;
}

export async function findDonationRequestById(
  id: ObjectId,
): Promise<DonationRequestDocument | null> {
  return db.collection<DonationRequestDocument>(COLLECTION).findOne({ _id: id });
}

export async function listDonationRequests(
  filter: ListFilter,
  pagination: { skip: number; limit: number },
): Promise<{ items: DonationRequestDocument[]; total: number }> {
  const query: Record<string, unknown> = {};
  if (filter.requesterId) query.requesterId = filter.requesterId;
  if (filter.status) query.status = filter.status;

  const collection = db.collection<DonationRequestDocument>(COLLECTION);
  const [items, total] = await Promise.all([
    collection
      .find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return { items, total };
}

export async function countDonationRequests(filter: ListFilter): Promise<number> {
  const query: Record<string, unknown> = {};
  if (filter.requesterId) query.requesterId = filter.requesterId;
  if (filter.status) query.status = filter.status;

  return db.collection<DonationRequestDocument>(COLLECTION).countDocuments(query);
}

export async function listPublicPendingRequests(pagination: {
  skip: number;
  limit: number;
}): Promise<{ items: DonationRequestDocument[]; total: number }> {
  return listDonationRequests({ status: 'pending' }, pagination);
}

export async function updateDonationRequest(
  id: ObjectId,
  updates: Record<string, unknown>,
  requesterId?: ObjectId,
): Promise<DonationRequestDocument | null> {
  const filter: Record<string, unknown> = { _id: id };
  if (requesterId) filter.requesterId = requesterId;

  const updated = await db
    .collection<DonationRequestDocument>(COLLECTION)
    .findOneAndUpdate(
      filter,
      { $set: { ...updates, updatedAt: new Date() } },
      { returnDocument: 'after' },
    );
  return updated;
}

export async function deleteDonationRequest(
  id: ObjectId,
  requesterId?: ObjectId,
): Promise<boolean> {
  const filter: Record<string, unknown> = { _id: id };
  if (requesterId) filter.requesterId = requesterId;

  const result = await db.collection<DonationRequestDocument>(COLLECTION).deleteOne(filter);
  return result.deletedCount === 1;
}
