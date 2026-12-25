import { z } from 'zod';

const optionalTrimmedString = (maxLength: number) =>
  z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(1).max(maxLength).optional(),
  );

export const createFundingSchema = z
  .object({
    amount: z
      .number({ error: 'amount must be a number' })
      .finite('amount must be a finite number')
      .positive('amount must be greater than 0')
      .refine(
        (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
        'amount can have at most 2 decimal places',
      ),
    phone: z.string().trim().max(20, 'phone is too long').optional(),
    postcode: z.string().trim().max(10, 'postcode is too long').optional(),
  })
  .strict();

export const verifyFundingSchema = z
  .object({
    transactionId: z
      .string({ error: 'transactionId must be a string' })
      .trim()
      .min(1, 'transactionId is required')
      .max(120, 'transactionId is too long'),
    valId: optionalTrimmedString(200),
  })
  .strict();

export const sslCommerzIpnSchema = z.object({
  tran_id: z
    .string({ error: 'tran_id must be a string' })
    .trim()
    .min(1, 'tran_id is required')
    .max(120, 'tran_id is too long'),
  val_id: optionalTrimmedString(200),
  status: z.string().trim().max(50).optional(),
});

export type CreateFundingInput = z.infer<typeof createFundingSchema>;
export type VerifyFundingInput = z.infer<typeof verifyFundingSchema>;
export type SslCommerzIpnInput = z.infer<typeof sslCommerzIpnSchema>;
