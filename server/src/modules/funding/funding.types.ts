import type { ObjectId } from 'mongodb';

export const FUNDING_STATUSES = ['PENDING', 'SUCCESS', 'FAILED', 'CANCELED'] as const;
export type FundingStatus = (typeof FUNDING_STATUSES)[number];
export type TerminalFundingStatus = Extract<FundingStatus, 'FAILED' | 'CANCELED'>;

export const FUNDING_PROVIDER_SSLCOMMERZ = 'SSLCOMMERZ' as const;

export interface FundingDocument {
  _id: ObjectId;
  userId: ObjectId;
  userName: string;
  amountMinor: number;
  currency: string;
  status: FundingStatus;
  provider: typeof FUNDING_PROVIDER_SSLCOMMERZ;
  transactionId: string;
  providerTransactionId: string | null;
  providerValidationId: string | null;
  date: Date | null;
  paidAt: Date | null;
  failureReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicFundingResponse {
  id: string;
  userName: string;
  amount: number;
  date: string | null;
}

export interface FundingStatusResponse {
  id: string;
  transactionId: string;
  amount: number;
  currency: string;
  status: FundingStatus;
  date: string | null;
}

export interface FundingSummaryResponse {
  totalFunding: number;
}
