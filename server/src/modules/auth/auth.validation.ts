import { z } from 'zod';
import { BLOOD_GROUPS } from '../../auth/types.js';
import { isValidDistrict, isValidDistrictUpazila } from '../../lib/locations.js';

const avatarSchema = z
  .string()
  .trim()
  .max(2048, 'avatar must be at most 2048 characters')
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'avatar must be a valid http(s) URL');

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'name is required').max(100, 'name must be at most 100 characters'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email('email must be a valid email address'))
      .pipe(z.string().max(254, 'email must be at most 254 characters')),
    avatar: avatarSchema.optional(),
    bloodGroup: z.enum(BLOOD_GROUPS, { error: 'bloodGroup must be a valid blood group' }),
    district: z
      .string()
      .trim()
      .min(1, 'district is required')
      .max(100, 'district must be at most 100 characters'),
    upazila: z
      .string()
      .trim()
      .min(1, 'upazila is required')
      .max(100, 'upazila must be at most 100 characters'),
    password: z
      .string()
      .min(8, 'password must be at least 8 characters')
      .max(128, 'password must be at most 128 characters'),
    confirmPassword: z.string().min(1, 'confirmPassword is required'),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .superRefine((data, context) => {
    if (!isValidDistrict(data.district)) {
      context.addIssue({
        code: 'custom',
        path: ['district'],
        message: 'district must be a valid Bangladesh district',
      });
      return;
    }

    if (!isValidDistrictUpazila(data.district, data.upazila)) {
      context.addIssue({
        code: 'custom',
        path: ['upazila'],
        message: 'upazila must belong to the selected district',
      });
    }
  });

export type RegisterInput = z.infer<typeof registerSchema>;
