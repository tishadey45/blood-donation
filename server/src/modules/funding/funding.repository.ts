import type { ObjectId } from 'mongodb';
import { db } from '../../config/db.js';
import type {
  FundingDocument,
  TerminalFundingStatus,
} from './funding.types.js';

const COLLECTION = 'funds';

interface FundingSumResult {
  totalMinor: number;
}

export async function sumSuccessfulFundingMinor(): Promise<number> {
  const [result] = await db
    .collection<FundingDocument>(COLLECTION)
    .aggregate<FundingSumResult>([
      { $match: { status: 'SUCCESS' } },
      { $group: { _id: null, totalMinor: { $sum: '$amountMinor' } } },
    ])
    .toArray();

  return result?.totalMinor ?? 0;
}

export async function insertFunding(document: FundingDocument): Promise<FundingDocument> {
  await db.collection<FundingDocument>(COLLECTION).insertOne(document);
  return document;
}

export async function findFundingByTransactionId(
  transactionId: string,
): Promise<FundingDocument | null> {
  return db.collection<FundingDocument>(COLLECTION).findOne({ transactionId });
}

export async function findFundingForUser(
  transactionId: string,
  userId: ObjectId,
): Promise<FundingDocument | null> {
  return db.collection<FundingDocument>(COLLECTION).findOne({ transactionId, userId });
}

export async function listSuccessfulFunds(pagination: {
  skip: number;
  limit: number;
}): Promise<FundingDocument[]> {
  return db
    .collection<FundingDocument>(COLLECTION)
    .find({ status: 'SUCCESS' })
    .sort({ date: -1, _id: -1 })
    .skip(pagination.skip)
    .limit(pagination.limit)
    .toArray();
}

export async function countSuccessfulFunds(): Promise<number> {
  return db.collection<FundingDocument>(COLLECTION).countDocuments({ status: 'SUCCESS' });
}

export async function markFundingSuccessful(
  transactionId: string,
  details: {
    providerTransactionId: string | null;
    providerValidationId: string | null;
    date: Date;
    paidAt: Date;
  },
): Promise<FundingDocument | null> {
  return db.collection<FundingDocument>(COLLECTION).findOneAndUpdate(
    { transactionId, status: 'PENDING' },
    {
      $set: {
        status: 'SUCCESS',
        providerTransactionId: details.providerTransactionId,
        providerValidationId: details.providerValidationId,
        date: details.date,
        paidAt: details.paidAt,
        failureReason: null,
        updatedAt: details.paidAt,
      },
    },
    { returnDocument: 'after' },
  );
}

export async function markFundingFailed(
  transactionId: string,
  status: TerminalFundingStatus,
  failureReason: string,
): Promise<FundingDocument | null> {
  return db.collection<FundingDocument>(COLLECTION).findOneAndUpdate(
    { transactionId, status: 'PENDING' },
    {
      $set: {
        status,
        failureReason: failureReason.slice(0, 500),
        updatedAt: new Date(),
      },
    },
    { returnDocument: 'after' },
  );
}
