export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const ROLES = ["ADMIN", "DONOR", "VOLUNTEER"] as const;

export type UserRole = (typeof ROLES)[number];

export const ACCOUNT_STATUSES = ["ACTIVE", "BLOCKED"] as const;

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const DONATION_REQUEST_STATUSES = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;

export type DonationRequestStatus = (typeof DONATION_REQUEST_STATUSES)[number];
