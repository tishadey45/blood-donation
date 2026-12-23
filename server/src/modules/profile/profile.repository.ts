import { db } from '../../config/db.js';
import { mapUserDocument, toObjectId } from '../../auth/session.js';
import type { AuthUser } from '../../auth/types.js';
import type { ProfileUpdateInput } from './profile.validation.js';

interface UserDocument {
  _id: import('mongodb').ObjectId;
  name: string;
  email: string;
  image?: string | null;
  role?: string;
  status?: string;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}

export async function updateUserProfile(id: string, input: ProfileUpdateInput): Promise<AuthUser | null> {
  const objectId = toObjectId(id);
  if (!objectId) {
    return null;
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (input.name !== undefined) updates.name = input.name;
  if (input.avatar !== undefined) updates.image = input.avatar;
  if (input.bloodGroup !== undefined) updates.bloodGroup = input.bloodGroup;
  if (input.district !== undefined) updates.district = input.district;
  if (input.upazila !== undefined) updates.upazila = input.upazila;

  const updated = await db
    .collection<UserDocument>('user')
    .findOneAndUpdate({ _id: objectId }, { $set: updates }, { returnDocument: 'after' });

  return updated ? mapUserDocument(updated) : null;
}
