import type { AuthUser } from '../../auth/types.js';
import { updateUserProfile } from './profile.repository.js';
import type { ProfileUpdateInput } from './profile.validation.js';

export function getCurrentUser(user: AuthUser): AuthUser {
  return user;
}

export async function updateProfile(userId: string, input: ProfileUpdateInput): Promise<AuthUser> {
  const updated = await updateUserProfile(userId, input);
  if (!updated) {
    throw new Error('Profile update failed');
  }
  return updated;
}
