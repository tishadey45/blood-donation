import { z } from 'zod';
import { BLOOD_GROUPS } from '../../auth/types.js';
import { isValidDistrict, isValidDistrictUpazila } from '../../lib/locations.js';
import { paginationQuerySchema } from '../../lib/pagination.js';

export const donorSearchQuerySchema = paginationQuerySchema
  .extend({
    bloodGroup: z
      .enum(BLOOD_GROUPS, { error: 'bloodGroup must be a valid blood group' })
      .optional(),
    district: z
      .string()
      .trim()
      .min(1, 'district cannot be empty')
      .max(100, 'district must be at most 100 characters')
      .optional(),
    upazila: z
      .string()
      .trim()
      .min(1, 'upazila cannot be empty')
      .max(100, 'upazila must be at most 100 characters')
      .optional(),
  })
  .strict()
  .superRefine((data, context) => {
    if (!data.bloodGroup && !data.district && !data.upazila) {
      context.addIssue({
        code: 'custom',
        path: [],
        message: 'At least one of bloodGroup, district, or upazila is required',
      });
      return;
    }

    if (data.district !== undefined && !isValidDistrict(data.district)) {
      context.addIssue({
        code: 'custom',
        path: ['district'],
        message: 'district must be a valid Bangladesh district',
      });
      return;
    }

    if (data.upazila !== undefined && data.district === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['upazila'],
        message: 'district is required when upazila is provided',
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

export type DonorSearchQuery = z.infer<typeof donorSearchQuerySchema>;
