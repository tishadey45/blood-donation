import { z } from 'zod';
import { BLOOD_GROUPS } from '../../auth/types.js';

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

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(1, 'name is required').max(100, 'name must be at most 100 characters').optional(),
    avatar: avatarSchema.optional(),
    bloodGroup: z.enum(BLOOD_GROUPS, { error: 'bloodGroup must be a valid blood group' }).optional(),
    district: z
      .string()
      .trim()
      .min(1, 'district is required')
      .max(100, 'district must be at most 100 characters')
      .optional(),
    upazila: z
      .string()
      .trim()
      .min(1, 'upazila is required')
      .max(100, 'upazila must be at most 100 characters')
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one profile field is required',
  });

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
