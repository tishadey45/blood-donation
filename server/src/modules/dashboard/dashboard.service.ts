import { fetchDashboardStats } from './dashboard.repository.js';
import type { DashboardStatsResponse } from './dashboard.types.js';

export async function getDashboardStats(): Promise<DashboardStatsResponse> {
  const stats = await fetchDashboardStats();

  return {
    totalDonors: stats.totalDonors,
    totalFunding: stats.totalFundingMinor / 100,
    totalBloodDonationRequests: stats.totalBloodDonationRequests,
  };
}
