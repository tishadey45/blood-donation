import type { BloodGroup } from "./domain";

export const DONOR_SEARCH_PAGE_SIZE = 9;

export interface DonorSearchFormValues {
  bloodGroup: BloodGroup | "";
  district: string;
  upazila: string;
}

export interface DonorSearchCriteria {
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
}

export interface DonorSearchValidation {
  valid: boolean;
  error: string | null;
  criteria: DonorSearchCriteria | null;
}

export interface DonorPaginationState {
  totalPages: number;
  canGoPrevious: boolean;
  canGoNext: boolean;
}

export function validateDonorSearchCriteria(
  values: DonorSearchFormValues,
): DonorSearchValidation {
  const district = values.district.trim();
  const upazila = values.upazila.trim();
  const bloodGroup = values.bloodGroup;

  if (upazila && !district) {
    return {
      valid: false,
      error: "Select a district before choosing an upazila.",
      criteria: null,
    };
  }

  if (!bloodGroup && !district && !upazila) {
    return {
      valid: false,
      error: "Select at least one filter to search for donors.",
      criteria: null,
    };
  }

  return {
    valid: true,
    error: null,
    criteria: {
      ...(bloodGroup ? { bloodGroup } : {}),
      ...(district ? { district } : {}),
      ...(upazila ? { upazila } : {}),
    },
  };
}

export function getDonorSearchError(error: unknown): string {
  if (error && typeof error === "object") {
    const candidate = error as { status?: unknown; code?: unknown };
    const status = typeof candidate.status === "number" ? candidate.status : null;
    const code = typeof candidate.code === "string" ? candidate.code : null;

    if (status === 0 || code === "NETWORK_ERROR") {
      return "Unable to reach the server. Please check your connection and try again.";
    }
    if (status === 400) {
      return "Please check your search filters and try again.";
    }
    if (status !== null && status >= 500) {
      return "Unable to search donors right now. Please try again later.";
    }
  }

  return "Unable to search donors. Please try again.";
}

export function getDonorSearchPaginationState(
  page: number,
  total: number,
  pageSize: number,
  loading: boolean,
): DonorPaginationState {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(Math.max(0, total) / safePageSize));

  return {
    totalPages,
    canGoPrevious: !loading && page > 1,
    canGoNext: !loading && page < totalPages,
  };
}

export function getSafeDonorAvatarUrl(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value.trim());
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      url.username ||
      url.password
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function getDonorInitials(name: string): string {
  const source = name.trim();
  if (!source) {
    return "?";
  }

  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}
