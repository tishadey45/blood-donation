import { z } from 'zod';
import { BLOOD_GROUPS } from '../../auth/types.js';
import { isValidDistrict, isValidDistrictUpazila } from '../../lib/locations.js';
import { paginationQuerySchema } from '../../lib/pagination.js';
import {
  DONATION_REQUEST_STATUSES,
  FINAL_DONATION_REQUEST_STATUSES,
} from './donation-request.types.js';

const trimmedString = (field: string, max: number) =>
  z
    .string({ error: `${field} must be a string` })
    .trim()
    .min(1, `${field} is required`)
    .max(max, `${field} must be at most ${max} characters`);

const donationDateSchema = z
  .string({ error: 'donationDate must be a string' })
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'donationDate must be in YYYY-MM-DD format')
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, 'donationDate must be a valid calendar date');

const donationTimeSchema = z
  .string({ error: 'donationTime must be a string' })
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'donationTime must be in HH:mm format');

const donationRequestFields = {
  recipientName: trimmedString('recipientName', 100),
  recipientDistrict: trimmedString('recipientDistrict', 100),
  recipientUpazila: trimmedString('recipientUpazila', 100),
  hospitalName: trimmedString('hospitalName', 150),
  fullAddress: trimmedString('fullAddress', 250),
  bloodGroup: z.enum(BLOOD_GROUPS, { error: 'bloodGroup must be a valid blood group' }),
  donationDate: donationDateSchema,
  donationTime: donationTimeSchema,
  requestMessage: trimmedString('requestMessage', 1000),
};

export const createDonationRequestSchema = z
  .object(donationRequestFields)
  .strict()
  .superRefine((data, context) => {
    if (!isValidDistrict(data.recipientDistrict)) {
      context.addIssue({
        code: 'custom',
        path: ['recipientDistrict'],
        message: 'recipientDistrict must be a valid Bangladesh district',
      });
      return;
    }

    if (!isValidDistrictUpazila(data.recipientDistrict, data.recipientUpazila)) {
      context.addIssue({
        code: 'custom',
        path: ['recipientUpazila'],
        message: 'recipientUpazila must belong to the selected district',
      });
    }
  });

export const updateDonationRequestSchema = z
  .object({
    recipientName: donationRequestFields.recipientName.optional(),
    recipientDistrict: donationRequestFields.recipientDistrict.optional(),
    recipientUpazila: donationRequestFields.recipientUpazila.optional(),
    hospitalName: donationRequestFields.hospitalName.optional(),
    fullAddress: donationRequestFields.fullAddress.optional(),
    bloodGroup: donationRequestFields.bloodGroup.optional(),
    donationDate: donationRequestFields.donationDate.optional(),
    donationTime: donationRequestFields.donationTime.optional(),
    requestMessage: donationRequestFields.requestMessage.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one editable field is required',
  })
  .superRefine((data, context) => {
    if (data.recipientDistrict !== undefined && !isValidDistrict(data.recipientDistrict)) {
      context.addIssue({
        code: 'custom',
        path: ['recipientDistrict'],
        message: 'recipientDistrict must be a valid Bangladesh district',
      });
      return;
    }

    if (
      data.recipientDistrict !== undefined &&
      data.recipientUpazila !== undefined &&
      !isValidDistrictUpazila(data.recipientDistrict, data.recipientUpazila)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['recipientUpazila'],
        message: 'recipientUpazila must belong to the selected district',
      });
    }
  });

export const confirmDonationRequestSchema = z.object({}).strict().default({});

export const updateDonationRequestStatusSchema = z
  .object({
    status: z.enum(FINAL_DONATION_REQUEST_STATUSES, {
      error: 'status must be either done or canceled',
    }),
  })
  .strict();

export const donationRequestIdParamSchema = z
  .object({
    id: z
      .string({ error: 'id must be a string' })
      .regex(/^[a-fA-F0-9]{24}$/, 'id must be a valid 24-character ObjectId'),
  })
  .strict();

export const listDonationRequestsQuerySchema = paginationQuerySchema
  .extend({
    status: z.enum(DONATION_REQUEST_STATUSES, { error: 'status must be a valid request status' }).optional(),
  })
  .strict();

export const publicDonationRequestsQuerySchema = paginationQuerySchema.strict();

export type CreateDonationRequestInput = z.infer<typeof createDonationRequestSchema>;
export type UpdateDonationRequestInput = z.infer<typeof updateDonationRequestSchema>;
export type UpdateDonationRequestStatusInput = z.infer<typeof updateDonationRequestStatusSchema>;
export type DonationRequestIdParams = z.infer<typeof donationRequestIdParamSchema>;
export type ListDonationRequestsQuery = z.infer<typeof listDonationRequestsQuerySchema>;
export type PublicDonationRequestsQuery = z.infer<typeof publicDonationRequestsQuerySchema>;
