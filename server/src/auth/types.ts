export const ROLES = ['ADMIN', 'DONOR', 'VOLUNTEER'] as const;
export type UserRole = (typeof ROLES)[number];

export const ACCOUNT_STATUSES = ['ACTIVE', 'BLOCKED'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export interface AuthUser {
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

declare global {
  namespace Express {
    interface Request {
      auth?: AuthUser;
    }
  }
}
