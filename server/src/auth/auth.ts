import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { betterAuth } from 'better-auth';
import { jwt } from 'better-auth/plugins';
import { client, db } from '../config/db.js';
import { env } from '../config/env.js';

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.CLIENT_ORIGIN],
  database: mongodbAdapter(db, { client }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: ['ADMIN', 'DONOR', 'VOLUNTEER'],
        required: true,
        defaultValue: 'DONOR',
        input: false,
      },
      status: {
        type: ['ACTIVE', 'BLOCKED'],
        required: true,
        defaultValue: 'ACTIVE',
        input: false,
      },
      bloodGroup: {
        type: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
        required: true,
        input: true,
      },
      district: {
        type: 'string',
        required: true,
        input: true,
      },
      upazila: {
        type: 'string',
        required: true,
        input: true,
      },
    },
  },
  plugins: [
    jwt({
      jwt: {
        definePayload: ({ user }) => ({ sub: user.id }),
        getSubject: ({ user }) => user.id,
      },
    }),
  ],
});
