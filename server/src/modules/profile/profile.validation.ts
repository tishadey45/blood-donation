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
  })
  .superRefine((data, context) => {
    if (data.district !== undefined && !isValidDistrict(data.district)) {
      context.addIssue({
        code: 'custom',
        path: ['district'],
        message: 'district must be a valid Bangladesh district',
      });
      return;
    }

    if (
      data.district !== undefined &&
      data.upazila !== undefined &&
      !isValidDistrictUpazila(data.district, data.upazila)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['upazila'],
        message: 'upazila must belong to the selected district',
      });
    }
  });

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
