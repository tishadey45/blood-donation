import type { IndexDescription } from 'mongodb';
import { db } from './db.js';

const indexDefinitions: ReadonlyArray<{
  collection: string;
  indexes: ReadonlyArray<IndexDescription>;
}> = [
  {
    collection: 'user',
    indexes: [
      { name: 'role_1_status_1', key: { role: 1, status: 1 } },
      {
        name: 'role_1_bloodGroup_1_district_1_upazila_1',
        key: { role: 1, bloodGroup: 1, district: 1, upazila: 1 },
      },
      { name: 'status_1_createdAt_-1', key: { status: 1, createdAt: -1 } },
      { name: 'createdAt_-1', key: { createdAt: -1 } },
    ],
  },
  {
    collection: 'donationRequests',
    indexes: [
      { name: 'status_1_createdAt_-1', key: { status: 1, createdAt: -1 } },
      { name: 'requesterId_1_createdAt_-1', key: { requesterId: 1, createdAt: -1 } },
      {
        name: 'status_1_bloodGroup_1_recipientDistrict_1_recipientUpazila_1_createdAt_-1',
        key: {
          status: 1,
          bloodGroup: 1,
          recipientDistrict: 1,
          recipientUpazila: 1,
          createdAt: -1,
        },
      },
    ],
  },
  {
    collection: 'funds',
    indexes: [
      { name: 'date_-1', key: { date: -1 } },
      { name: 'status_1_date_-1', key: { status: 1, date: -1 } },
      {
        name: 'transactionId_1',
        key: { transactionId: 1 },
        unique: true,
        partialFilterExpression: { transactionId: { $type: 'string' } },
      },
      {
        name: 'providerTransactionId_1',
        key: { providerTransactionId: 1 },
        unique: true,
        partialFilterExpression: { providerTransactionId: { $type: 'string' } },
      },
      {
        name: 'providerValidationId_1',
        key: { providerValidationId: 1 },
        unique: true,
        partialFilterExpression: { providerValidationId: { $type: 'string' } },
      },
    ],
  },
];

export async function ensureIndexes(): Promise<void> {
  for (const { collection, indexes } of indexDefinitions) {
    await db.collection(collection).createIndexes([...indexes]);

    const existing = await db.collection(collection).indexes();
    const existingNames = new Set(existing.map((index) => index.name));
    const indexNames = indexes
      .map((index) => index.name)
      .filter((name): name is string => typeof name === 'string');
    const missing = indexNames.filter((name) => !existingNames.has(name));

    if (missing.length > 0) {
      throw new Error(`Missing indexes on ${collection}: ${missing.join(', ')}`);
    }
  }
}
