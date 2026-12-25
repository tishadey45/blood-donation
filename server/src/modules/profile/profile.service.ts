import type { AuthUser } from '../../auth/types.js';
import { findUserById } from '../../auth/session.js';
import { HttpError } from '../../lib/http-error.js';
import { isValidDistrict, isValidDistrictUpazila } from '../../lib/locations.js';
import { updateUserProfile } from './profile.repository.js';
import type { ProfileUpdateInput } from './profile.validation.js';

export function getCurrentUser(user: AuthUser): AuthUser {
  return user;
}

export async function updateProfile(userId: string, input: ProfileUpdateInput): Promise<AuthUser> {
  if (input.district !== undefined || input.upazila !== undefined) {
    const currentUser = await findUserById(userId);
    if (!currentUser) {
      throw HttpError.notFound('User not found');
    }

    const nextDistrict = input.district ?? currentUser.district;
    const nextUpazila = input.upazila ?? currentUser.upazila;

    if (!isValidDistrict(nextDistrict)) {
      throw HttpError.badRequest('district must be a valid Bangladesh district');
    }
    if (!isValidDistrictUpazila(nextDistrict, nextUpazila)) {
      throw HttpError.badRequest('upazila must belong to the selected district');
    }
  }

  const updated = await updateUserProfile(userId, input);
  if (!updated) {
    throw new Error('Profile update failed');
  }
  return updated;
}
