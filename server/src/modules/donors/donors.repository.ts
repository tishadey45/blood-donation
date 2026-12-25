import { db } from '../../config/db.js';
import type {
  DonorSearchFilter,
  PublicDonorDocument,
} from './donors.types.js';

const COLLECTION = 'user';

const PUBLIC_DONOR_PROJECTION = {
  _id: 1,
  name: 1,
  image: 1,
  bloodGroup: 1,
  district: 1,
  upazila: 1,
  createdAt: 1,
} as const;

function buildQuery(filter: DonorSearchFilter): Record<string, unknown> {
  const query: Record<string, unknown> = {
    role: 'DONOR',
    status: 'ACTIVE',
  };

  if (filter.bloodGroup) {
    query.bloodGroup = filter.bloodGroup;
  }
  if (filter.district) {
    query.district = filter.district;
  }
  if (filter.upazila) {
    query.upazila = filter.upazila;
  }

  return query;
}

export async function countActiveDonors(filter: DonorSearchFilter): Promise<number> {
  return db.collection<PublicDonorDocument>(COLLECTION).countDocuments(buildQuery(filter));
}

export async function searchActiveDonors(
  filter: DonorSearchFilter,
  pagination: { skip: number; limit: number },
): Promise<PublicDonorDocument[]> {
  return db
    .collection<PublicDonorDocument>(COLLECTION)
    .find(buildQuery(filter), { projection: PUBLIC_DONOR_PROJECTION })
    .sort({ createdAt: -1, _id: -1 })
    .skip(pagination.skip)
    .limit(pagination.limit)
    .toArray();
}
