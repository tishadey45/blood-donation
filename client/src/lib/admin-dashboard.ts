export interface AdminDashboardStats {
  totalDonors: number;
  totalFunding: number;
  totalBloodDonationRequests: number;
}

export interface AdminDashboardCardConfig {
  key: "donors" | "funding" | "requests";
  title: string;
  value: string;
}

export function getAdminWelcomeName(name?: string | null): string {
  return name?.trim() || "Admin";
}

export function buildAdminDashboardCards(
  stats: AdminDashboardStats,
  formatCurrency: (amount: number) => string,
): AdminDashboardCardConfig[] {
  return [
    {
      key: "donors",
      title: "Total Donors",
      value: new Intl.NumberFormat("en-US").format(stats.totalDonors),
    },
    {
      key: "funding",
      title: "Total Funding",
      value: formatCurrency(stats.totalFunding),
    },
    {
      key: "requests",
      title: "Total Donation Requests",
      value: new Intl.NumberFormat("en-US").format(stats.totalBloodDonationRequests),
    },
  ];
}
