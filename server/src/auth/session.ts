import { ObjectId } from 'mongodb';
import { db } from '../config/db.js';
import {
  ACCOUNT_STATUSES,
  BLOOD_GROUPS,
  ROLES,
  type AccountStatus,
  type AuthUser,
  type BloodGroup,
  type UserRole,
} from './types.js';

interface UserDocument {
  _id: ObjectId;
  name: string;
  email: string;
  image?: string | null;
  role?: string;
  status?: string;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

export function toObjectId(id: string): ObjectId | null {
  if (!OBJECT_ID_PATTERN.test(id) || !ObjectId.isValid(id)) {
    return null;
  }
  return new ObjectId(id);
}

export function mapUserDocument(doc: UserDocument): AuthUser | null {
  if (
    !ROLES.includes(doc.role as UserRole) ||
    !ACCOUNT_STATUSES.includes(doc.status as AccountStatus) ||
    !BLOOD_GROUPS.includes(doc.bloodGroup as BloodGroup) ||
    typeof doc.district !== 'string' ||
    typeof doc.upazila !== 'string'
  ) {
    return null;
  }

  return {
    id: doc._id.toHexString(),
    name: doc.name,
    email: doc.email,
    avatar: doc.image ?? null,
    bloodGroup: doc.bloodGroup as BloodGroup,
    district: doc.district,
    upazila: doc.upazila,
    role: doc.role as UserRole,
    status: doc.status as AccountStatus,
  };
}

export async function findUserById(id: string): Promise<AuthUser | null> {
  const objectId = toObjectId(id);
  if (!objectId) {
    return null;
  }

  const doc = await db.collection<UserDocument>('user').findOne({ _id: objectId });
  return doc ? mapUserDocument(doc) : null;
}
