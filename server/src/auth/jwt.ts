import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env } from '../config/env.js';
import { HttpError } from '../lib/http-error.js';

const JWT_ALGORITHMS = ['EdDSA'] as const;

const jwks = createRemoteJWKSet(new URL(`${env.BETTER_AUTH_URL}/api/auth/jwks`));

export async function verifyAccessToken(token: string): Promise<string> {
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: env.BETTER_AUTH_URL,
      audience: env.BETTER_AUTH_URL,
      algorithms: [...JWT_ALGORITHMS],
    });

    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      throw new Error('Missing subject');
    }

    return payload.sub;
  } catch {
    throw HttpError.unauthenticated('Invalid or expired token');
  }
}
