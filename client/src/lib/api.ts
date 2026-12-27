import type { BloodGroup, DonationRequestStatus } from "./domain";

export type { DonationRequestStatus };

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

export type FundingStatus = "PENDING" | "SUCCESS" | "FAILED" | "CANCELED";

export interface FundingRecord {
  id: string;
  userName: string;
  amount: number;
  date: string | null;
}

export interface FundingListPage {
  items: FundingRecord[];
  meta: PaginationMeta;
}

export interface FundingStatusRecord {
  id: string;
  transactionId: string;
  amount: number;
  currency: string;
  status: FundingStatus;
  date: string | null;
}

export interface ListFundsParams {
  page?: number;
  pageSize?: number;
}

export interface CreateFundingInput {
  amount: number;
  phone?: string;
  postcode?: string;
}

export interface CreateFundingResult {
  funding: FundingStatusRecord;
  paymentUrl: string;
}

export interface VerifyFundingInput {
  transactionId: string;
  valId?: string;
}

export interface FundingSummary {
  totalFunding: number;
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

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface DonationRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationRequestStatus;
  donatedByUserId: string | null;
  donatedByName: string | null;
  donatedByEmail: string | null;
  donatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DonationRequestsPage {
  items: DonationRequest[];
  meta: PaginationMeta;
}

export interface PublicDonationRequest {
  id: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
}

export interface PublicDonationRequestsPage {
  items: PublicDonationRequest[];
  meta: PaginationMeta;
}

export interface PublicDonor {
  id: string;
  name: string;
  avatar: string | null;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
}

export interface PublicDonorsPage {
  items: PublicDonor[];
  meta: PaginationMeta;
}

export interface SearchPublicDonorsParams {
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
  page?: number;
  pageSize?: number;
}

export interface UpdateDonationRequestInput {
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}

export interface CreateDonationRequestInput {
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}

export interface ListDonationRequestsParams {
  page?: number;
  pageSize?: number;
  status?: DonationRequestStatus;
}

export interface ListPublicDonationRequestsParams {
  page?: number;
  pageSize?: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: UserRole;
  status: AccountStatus;
}

export interface AdminUsersPage {
  items: AdminUser[];
  meta: PaginationMeta;
}

export interface ListAdminUsersParams {
  page?: number;
  pageSize?: number;
  status?: AccountStatus;
}

export type AssignableAdminUserRole = "VOLUNTEER" | "ADMIN";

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

async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  includeMeta = false,
): Promise<T> {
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
    if (includeMeta) {
      return payload as T;
    }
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

function authHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function searchPublicDonors(
  params: SearchPublicDonorsParams = {},
): Promise<PublicDonorsPage> {
  const searchParams = new URLSearchParams();
  if (params.bloodGroup) {
    searchParams.set("bloodGroup", params.bloodGroup);
  }
  const district = params.district?.trim();
  if (district) {
    searchParams.set("district", district);
  }
  const upazila = params.upazila?.trim();
  if (upazila) {
    searchParams.set("upazila", upazila);
  }
  if (params.page !== undefined) {
    searchParams.set("page", String(params.page));
  }
  if (params.pageSize !== undefined) {
    searchParams.set("pageSize", String(params.pageSize));
  }

  const query = searchParams.toString();
  const payload = await apiRequest<{
    data: PublicDonor[];
    meta: PaginationMeta;
  }>(
    `${API_BASE}/donors/search${query ? `?${query}` : ""}`,
    {},
    true,
  );

  return {
    items: payload.data,
    meta: payload.meta,
  };
}

export async function listPublicDonationRequests(
  params: ListPublicDonationRequestsParams = {},
): Promise<PublicDonationRequestsPage> {
  const searchParams = new URLSearchParams();
  if (params.page !== undefined) {
    searchParams.set("page", String(params.page));
  }
  if (params.pageSize !== undefined) {
    searchParams.set("pageSize", String(params.pageSize));
  }

  const query = searchParams.toString();
  const payload = await apiRequest<{
    data: PublicDonationRequest[];
    meta: PaginationMeta;
  }>(
    `${API_BASE}/donation-requests/public${query ? `?${query}` : ""}`,
    {},
    true,
  );

  return {
    items: payload.data,
    meta: payload.meta,
  };
}

export async function listDonationRequests(
  token: string,
  params: ListDonationRequestsParams = {},
): Promise<DonationRequestsPage> {
  const searchParams = new URLSearchParams();
  if (params.page !== undefined) {
    searchParams.set("page", String(params.page));
  }
  if (params.pageSize !== undefined) {
    searchParams.set("pageSize", String(params.pageSize));
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }

  const query = searchParams.toString();
  const payload = await apiRequest<{
    data: DonationRequest[];
    meta: PaginationMeta;
  }>(
    `${API_BASE}/donation-requests${query ? `?${query}` : ""}`,
    { headers: authHeaders(token) },
    true,
  );

  return {
    items: payload.data,
    meta: payload.meta,
  };
}

export async function createDonationRequest(
  token: string,
  input: CreateDonationRequestInput,
): Promise<DonationRequest> {
  const data = await apiRequest<{ request: DonationRequest }>(
    `${API_BASE}/donation-requests`,
    {
      method: "POST",
      headers: {
        ...authHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  );
  return data.request;
}

export async function getDonationRequest(
  token: string,
  id: string,
): Promise<DonationRequest> {
  const data = await apiRequest<{ request: DonationRequest }>(
    `${API_BASE}/donation-requests/${encodeURIComponent(id)}`,
    { headers: authHeaders(token) },
  );
  return data.request;
}

export async function updateDonationRequest(
  token: string,
  id: string,
  input: UpdateDonationRequestInput,
): Promise<DonationRequest> {
  const data = await apiRequest<{ request: DonationRequest }>(
    `${API_BASE}/donation-requests/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: {
        ...authHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  );
  return data.request;
}

export async function deleteDonationRequest(
  token: string,
  id: string,
): Promise<{ id: string }> {
  return apiRequest<{ id: string }>(
    `${API_BASE}/donation-requests/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: authHeaders(token),
    },
  );
}

export async function updateDonationRequestStatus(
  token: string,
  id: string,
  status: "done" | "canceled",
): Promise<DonationRequest> {
  const data = await apiRequest<{ request: DonationRequest }>(
    `${API_BASE}/donation-requests/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      headers: {
        ...authHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status }),
    },
  );
  return data.request;
}

export async function confirmDonationRequest(
  token: string,
  id: string,
): Promise<DonationRequest> {
  const data = await apiRequest<{ request: DonationRequest }>(
    `${API_BASE}/donation-requests/${encodeURIComponent(id)}/confirm`,
    {
      method: "PATCH",
      headers: {
        ...authHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    },
  );
  return data.request;
}

export async function listFunds(
  token: string,
  params: ListFundsParams = {},
): Promise<FundingListPage> {
  const searchParams = new URLSearchParams();
  if (params.page !== undefined) {
    searchParams.set("page", String(params.page));
  }
  if (params.pageSize !== undefined) {
    searchParams.set("pageSize", String(params.pageSize));
  }

  const query = searchParams.toString();
  const payload = await apiRequest<{
    data: FundingRecord[];
    meta: PaginationMeta;
  }>(
    `${API_BASE}/funds${query ? `?${query}` : ""}`,
    { headers: authHeaders(token) },
    true,
  );

  return {
    items: payload.data,
    meta: payload.meta,
  };
}

export async function getFundingSummary(token: string): Promise<FundingSummary> {
  return apiRequest<FundingSummary>(`${API_BASE}/funds/summary`, {
    headers: authHeaders(token),
  });
}

export async function createFunding(
  token: string,
  input: CreateFundingInput,
): Promise<CreateFundingResult> {
  const body: { amount: number; phone?: string; postcode?: string } = {
    amount: input.amount,
  };
  const phone = input.phone?.trim();
  const postcode = input.postcode?.trim();
  if (phone) {
    body.phone = phone;
  }
  if (postcode) {
    body.postcode = postcode;
  }

  return apiRequest<CreateFundingResult>(`${API_BASE}/funds/give`, {
    method: "POST",
    headers: {
      ...authHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

export async function verifyFunding(
  token: string,
  input: VerifyFundingInput,
): Promise<FundingStatusRecord> {
  const body: { transactionId: string; valId?: string } = {
    transactionId: input.transactionId,
  };
  if (input.valId) {
    body.valId = input.valId;
  }

  const data = await apiRequest<{ funding: FundingStatusRecord }>(
    `${API_BASE}/funds/verify`,
    {
      method: "POST",
      headers: {
        ...authHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  return data.funding;
}

export async function listAdminUsers(
  token: string,
  params: ListAdminUsersParams = {},
): Promise<AdminUsersPage> {
  const searchParams = new URLSearchParams();
  if (params.page !== undefined) {
    searchParams.set("page", String(params.page));
  }
  if (params.pageSize !== undefined) {
    searchParams.set("pageSize", String(params.pageSize));
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }

  const query = searchParams.toString();
  const payload = await apiRequest<{
    data: AdminUser[];
    meta: PaginationMeta;
  }>(
    `${API_BASE}/admin/users${query ? `?${query}` : ""}`,
    { headers: authHeaders(token) },
    true,
  );

  return {
    items: payload.data,
    meta: payload.meta,
  };
}

export async function updateAdminUserStatus(
  token: string,
  id: string,
  status: AccountStatus,
): Promise<AdminUser> {
  const data = await apiRequest<{ user: AdminUser }>(
    `${API_BASE}/admin/users/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      headers: {
        ...authHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status }),
    },
  );
  return data.user;
}

export async function updateAdminUserRole(
  token: string,
  id: string,
  role: AssignableAdminUserRole,
): Promise<AdminUser> {
  const data = await apiRequest<{ user: AdminUser }>(
    `${API_BASE}/admin/users/${encodeURIComponent(id)}/role`,
    {
      method: "PATCH",
      headers: {
        ...authHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ role }),
    },
  );
  return data.user;
}
