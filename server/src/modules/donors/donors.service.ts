import { HttpError } from '../../lib/http-error.js';
import {
  getCanonicalDistrictName,
  getCanonicalUpazilaName,
} from '../../lib/locations.js';
import { resolvePagination } from '../../lib/pagination.js';
import { toPublicDonorResponse } from './donors.presenter.js';
import {
  countActiveDonors,
  searchActiveDonors,
} from './donors.repository.js';
import type {
  DonorSearchFilter,
  PublicDonorResponse,
} from './donors.types.js';
import type { DonorSearchQuery } from './donors.validation.js';

export async function searchPublicDonors(
  query: DonorSearchQuery,
): Promise<{
  items: PublicDonorResponse[];
  meta: { page: number; pageSize: number; total: number };
}> {
  const district = query.district
    ? (getCanonicalDistrictName(query.district) ?? undefined)
    : undefined;
  if (query.district && !district) {
    throw HttpError.badRequest('district must be a valid Bangladesh district');
  }

  const upazila =
    district && query.upazila
      ? (getCanonicalUpazilaName(district, query.upazila) ?? undefined)
      : undefined;
  if (query.upazila && !upazila) {
    throw HttpError.badRequest('upazila must belong to the selected district');
  }

  const filter: DonorSearchFilter = {
    bloodGroup: query.bloodGroup,
    district,
    upazila,
  };

  const total = await countActiveDonors(filter);
  const pagination = resolvePagination(
    { page: query.page, pageSize: query.pageSize },
    total,
  );
  const donors = await searchActiveDonors(filter, {
    skip: pagination.skip,
    limit: pagination.limit,
  });

  return {
    items: donors.map(toPublicDonorResponse),
    meta: pagination.meta,
  };
}
