import { APIError } from 'better-auth/api';
import { auth } from '../../auth/auth.js';
import { findUserById } from '../../auth/session.js';
import type { AuthUser } from '../../auth/types.js';
import { HttpError } from '../../lib/http-error.js';
import type { RegisterInput } from './auth.validation.js';

export async function registerUser(input: RegisterInput): Promise<AuthUser> {
  try {
    const result = await auth.api.signUpEmail({
      body: {
        name: input.name,
        email: input.email,
        password: input.password,
        ...(input.avatar ? { image: input.avatar } : {}),
        bloodGroup: input.bloodGroup,
        district: input.district,
        upazila: input.upazila,
      },
    });

    const user = await findUserById(result.user.id);
    if (!user) {
      throw new Error('Registered user could not be loaded');
    }

    return user;
  } catch (error) {
    if (error instanceof APIError) {
      const code = error.body?.code;
      if (code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' || code === 'USER_ALREADY_EXISTS') {
        throw HttpError.conflict('EMAIL_IN_USE', 'An account with this email already exists');
      }

      if (error.statusCode === 400 || error.statusCode === 422) {
        throw HttpError.badRequest(error.body?.message ?? 'Registration validation failed');
      }
    }

    throw error;
  }
}
