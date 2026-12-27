import { db } from '../../config/db.js';
import { sumSuccessfulFundingMinor } from '../funding/funding.repository.js';
import type { DashboardStatsCounts } from './dashboard.types.js';

interface CountResult {
  total: number;
}

async function countRegisteredDonors(): Promise<number> {
  const [result] = await db
    .collection('user')
    .aggregate<CountResult>([
      { $match: { role: 'DONOR' } },
      { $count: 'total' },
    ])
    .toArray();

  return result?.total ?? 0;
}

async function countAllDonationRequests(): Promise<number> {
  const [result] = await db
    .collection('donationRequests')
    .aggregate<CountResult>([{ $count: 'total' }])
    .toArray();

  return result?.total ?? 0;
}

export async function fetchDashboardStats(): Promise<DashboardStatsCounts> {
  const [totalDonors, totalFundingMinor, totalBloodDonationRequests] = await Promise.all([
    countRegisteredDonors(),
    sumSuccessfulFundingMinor(),
    countAllDonationRequests(),
  ]);

  return {
    totalDonors,
    totalFundingMinor,
    totalBloodDonationRequests,
  };
}
