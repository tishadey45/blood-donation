export const PUBLIC_DONATION_REQUESTS_PAGE_SIZE = 9;

export interface PublicPaginationState {
  totalPages: number;
  canGoPrevious: boolean;
  canGoNext: boolean;
}

export function getPublicPaginationState(
  page: number,
  total: number,
  pageSize: number,
  loading: boolean,
): PublicPaginationState {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(Math.max(0, total) / safePageSize));

  return {
    totalPages,
    canGoPrevious: !loading && page > 1,
    canGoNext: !loading && page < totalPages,
  };
}

export function getPublicDonationRequestsError(error: unknown): string {
  if (error && typeof error === "object") {
    const candidate = error as { status?: unknown; code?: unknown };
    const status = typeof candidate.status === "number" ? candidate.status : null;
    const code = typeof candidate.code === "string" ? candidate.code : null;

    if (status === 0 || code === "NETWORK_ERROR") {
      return "Unable to reach the server. Please check your connection and try again.";
    }
    if (status !== null && (status >= 500 || status === 401 || status === 403)) {
      return "Unable to load pending donation requests right now. Please try again later.";
    }
  }

  return "Unable to load pending donation requests. Please try again.";
}
