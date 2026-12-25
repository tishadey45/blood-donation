import type {
  FundingDocument,
  FundingStatusResponse,
  PublicFundingResponse,
} from './funding.types.js';

function toMajorUnits(amountMinor: number): number {
  return amountMinor / 100;
}

export function toPublicFundingResponse(doc: FundingDocument): PublicFundingResponse {
  return {
    id: doc._id.toHexString(),
    userName: doc.userName,
    amount: toMajorUnits(doc.amountMinor),
    date: doc.date ? doc.date.toISOString() : null,
  };
}

export function toFundingStatusResponse(doc: FundingDocument): FundingStatusResponse {
  return {
    id: doc._id.toHexString(),
    transactionId: doc.transactionId,
    amount: toMajorUnits(doc.amountMinor),
    currency: doc.currency,
    status: doc.status,
    date: doc.date ? doc.date.toISOString() : null,
  };
}
