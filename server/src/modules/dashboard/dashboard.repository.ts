import { db } from '../../config/db.js';
import type { DashboardStatsCounts } from './dashboard.types.js';

interface CountResult {
  total: number;
}

interface FundingSumResult {
  totalMinor: number;
}

async function countActiveDonors(): Promise<number> {
  const [result] = await db
    .collection('user')
    .aggregate<CountResult>([
      { $match: { role: 'DONOR', status: 'ACTIVE' } },
      { $count: 'total' },
    ])
    .toArray();

  return result?.total ?? 0;
}

async function sumSuccessfulFundingMinor(): Promise<number> {
  const [result] = await db
    .collection('funds')
    .aggregate<FundingSumResult>([
      { $match: { status: 'SUCCESS' } },
      { $group: { _id: null, totalMinor: { $sum: '$amountMinor' } } },
    ])
    .toArray();

  return result?.totalMinor ?? 0;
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
    countActiveDonors(),
    sumSuccessfulFundingMinor(),
    countAllDonationRequests(),
  ]);

  return {
    totalDonors,
    totalFundingMinor,
    totalBloodDonationRequests,
  };
}
