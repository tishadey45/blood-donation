import type { BloodGroup } from "./domain";

export type UserRole = "ADMIN" | "DONOR" | "VOLUNTEER";
export type AccountStatus = "ACTIVE" | "BLOCKED";

export interface ApiFieldError {
  field: string;
  issue: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  status: AccountStatus;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
}

export interface DashboardStats {
  totalDonors: number;
  totalFunding: number;
  totalBloodDonationRequests: number;
}

export interface RegisterInput {
  name: string;
  email: string;
  avatar: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  password: string;
  confirmPassword: string;
}

export interface RegisteredUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role: UserRole;
  status: AccountStatus;
}

export type ProfileUser = RegisteredUser;

export interface ProfileUpdateInput {
  name?: string;
  avatar?: string;
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
}

export interface UpazilaLocation {
  id: string;
  name: string;
  bnName: string;
}

export interface DistrictLocation {
  id: string;
  name: string;
  bnName: string;
  upazilas: UpazilaLocation[];
}

const API_BASE = "/api/v1";
const AUTH_BASE = "/api/auth";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiFieldError[];

  constructor(
    status: number,
    code: string,
    message: string,
    details: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function readJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function parseErrorDetails(value: unknown): ApiFieldError[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }

    const detail = item as { field?: unknown; issue?: unknown };
    if (typeof detail.field !== "string" || typeof detail.issue !== "string") {
      return [];
    }

    return [{ field: detail.field, issue: detail.issue }];
  });
}

function toApiError(
  status: number,
  payload: unknown,
  fallbackMessage = `Request failed with status ${status}`,
): ApiError {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = (
      payload as {
        error?: { code?: unknown; message?: unknown; details?: unknown };
      }
    ).error;
    const code = typeof error?.code === "string" ? error.code : "REQUEST_FAILED";
    const message = typeof error?.message === "string" ? error.message : fallbackMessage;
    return new ApiError(status, code, message, parseErrorDetails(error?.details));
  }

  if (payload && typeof payload === "object") {
    const authError = payload as { code?: unknown; message?: unknown };
    if (typeof authError.code === "string" || typeof authError.message === "string") {
      const code =
        typeof authError.code === "string" ? authError.code : "REQUEST_FAILED";
      const message =
        typeof authError.message === "string"
          ? authError.message
          : fallbackMessage;
      return new ApiError(status, code, message);
    }
  }

  return new ApiError(status, "REQUEST_FAILED", fallbackMessage);
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: "include",
      cache: "no-store",
      headers,
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Unable to reach the server. Please try again.");
  }

  const payload = await readJsonSafe(response);

  if (!response.ok) {
    throw toApiError(response.status, payload);
  }

  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload
  ) {
    return (payload as { data: T }).data;
  }

  return payload as T;
}

async function acquireJwtToken(fallbackHeaderToken: string | null): Promise<string | null> {
  if (fallbackHeaderToken) {
    return fallbackHeaderToken;
  }

  try {
    const response = await fetch(`${AUTH_BASE}/token`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return null;
    }
    const payload = (await readJsonSafe(response)) as { token?: unknown } | null;
    return typeof payload?.token === "string" ? payload.token : null;
  } catch {
    return null;
  }
}

export async function getAuthSession(): Promise<AuthSession | null> {
  let response: Response;
  try {
    response = await fetch(`${AUTH_BASE}/get-session`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Unable to reach the authentication server.");
  }

  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    const payload = await readJsonSafe(response);
    throw toApiError(response.status, payload, "Unable to load your session.");
  }

  const payload = (await readJsonSafe(response)) as {
    user?: AuthUser;
  } | null;

  if (!payload?.user) {
    return null;
  }

  const token = await acquireJwtToken(response.headers.get("set-auth-jwt"));
  if (!token) {
    throw new ApiError(
      401,
      "UNAUTHENTICATED",
      "Your session is active, but an API token could not be obtained. Please sign in again.",
    );
  }

  return { user: payload.user, token };
}

export async function registerUser(input: RegisterInput): Promise<RegisteredUser> {
  const data = await apiRequest<{ user: RegisteredUser }>(
    `${API_BASE}/auth/register`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  );

  return data.user;
}

export async function getMyProfile(token: string): Promise<ProfileUser> {
  const data = await apiRequest<{ user: ProfileUser }>(`${API_BASE}/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return data.user;
}

export async function updateMyProfile(
  token: string,
  input: ProfileUpdateInput,
): Promise<ProfileUser> {
  const data = await apiRequest<{ user: ProfileUser }>(`${API_BASE}/me/profile`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  return data.user;
}

export async function loginWithEmail(input: {
  email: string;
  password: string;
}): Promise<void> {
  await apiRequest<unknown>(`${AUTH_BASE}/sign-in/email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      password: input.password,
    }),
  });
}

export async function signOut(): Promise<void> {
  await apiRequest<unknown>(`${AUTH_BASE}/sign-out`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });
}

export async function getDashboardStats(token: string): Promise<DashboardStats> {
  return apiRequest<DashboardStats>(`${API_BASE}/dashboard/stats`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function getLocations(): Promise<DistrictLocation[]> {
  const data = await apiRequest<{ districts: DistrictLocation[] }>(
    `${API_BASE}/locations`,
  );
  return data.districts;
}
