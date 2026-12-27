import { ObjectId } from 'mongodb';
import type { AuthUser } from '../../auth/types.js';
import { toObjectId } from '../../auth/session.js';
import { env } from '../../config/env.js';
import { HttpError } from '../../lib/http-error.js';
import { logger } from '../../lib/logger.js';
import {
  resolvePagination,
  type PaginationMeta,
  type PaginationQuery,
} from '../../lib/pagination.js';
import {
  initializeSslCommerzPayment,
  isSslCommerzConfigured,
  querySslCommerzTransaction,
  validateSslCommerzPayment,
  type SslCommerzVerificationResult,
} from './providers/sslcommerz.client.js';
import { toFundingStatusResponse, toPublicFundingResponse } from './funding.presenter.js';
import {
  countSuccessfulFunds,
  findFundingByTransactionId,
  findFundingForUser,
  insertFunding,
  listSuccessfulFunds,
  markFundingFailed,
  markFundingSuccessful,
  sumSuccessfulFundingMinor,
} from './funding.repository.js';
import type {
  FundingDocument,
  FundingStatus,
  FundingStatusResponse,
  FundingSummaryResponse,
  PublicFundingResponse,
  TerminalFundingStatus,
} from './funding.types.js';
import type {
  CreateFundingInput,
  SslCommerzIpnInput,
  VerifyFundingInput,
} from './funding.validation.js';

const SUCCESS_STATUSES = new Set(['VALID', 'VALIDATED']);
const FAILED_STATUSES = new Set(['FAILED', 'INVALID_TRANSACTION', 'EXPIRED']);
const CANCELED_STATUSES = new Set(['CANCELLED', 'CANCELED']);
const PENDING_STATUSES = new Set(['PENDING', 'UNATTEMPTED']);
const BD_PHONE_PATTERN = /^(?:\+?880|0)1[3-9]\d{8}$/;
const BD_POSTCODE_PATTERN = /^\d{4}$/;
const SANDBOX_PLACEHOLDER_PHONE = '01700000000';
const SANDBOX_PLACEHOLDER_POSTCODE = '1000';

type VerificationOutcome =
  | { kind: 'SUCCESS' }
  | { kind: 'FAILED'; reason: string }
  | { kind: 'CANCELED'; reason: string }
  | { kind: 'PENDING' }
  | { kind: 'MISMATCH' };

interface AppliedVerification {
  status: FundingStatus;
  funding: FundingDocument;
  mismatch: boolean;
}

export interface CreateFundingResult {
  funding: FundingStatusResponse;
  paymentUrl: string;
}

export interface VerifyFundingResult {
  funding: FundingStatusResponse;
}

export interface IpnProcessingResult {
  received: true;
  status: FundingStatus | null;
}

function requireUserId(user: AuthUser): ObjectId {
  const objectId = toObjectId(user.id);
  if (!objectId) {
    throw HttpError.unauthenticated('Invalid user identity');
  }
  return objectId;
}

function assertPaymentConfigured(): void {
  if (!isSslCommerzConfigured()) {
    throw HttpError.serviceUnavailable('SSLCommerz payment configuration is missing');
  }
}

function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    normalized === '0.0.0.0'
  );
}

function isPublicHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !isLoopbackHostname(url.hostname);
  } catch {
    return false;
  }
}

function resolvePaymentContact(input: CreateFundingInput): { phone: string; postcode: string } {
  const phone = input.phone?.trim();
  const postcode = input.postcode?.trim();

  if (env.SSLCOMMERZ_STORE_IS_LIVE) {
    if (!phone || !BD_PHONE_PATTERN.test(phone)) {
      throw HttpError.badRequest(
        'phone must be a valid Bangladeshi mobile number for live payments',
      );
    }
    if (!postcode || !BD_POSTCODE_PATTERN.test(postcode)) {
      throw HttpError.badRequest(
        'postcode must be a valid 4-digit Bangladeshi postcode for live payments',
      );
    }
    return { phone, postcode };
  }

  if (phone && !BD_PHONE_PATTERN.test(phone)) {
    throw HttpError.badRequest('phone must be a valid Bangladeshi mobile number');
  }
  if (postcode && !BD_POSTCODE_PATTERN.test(postcode)) {
    throw HttpError.badRequest('postcode must be a valid 4-digit Bangladeshi postcode');
  }

  return {
    phone: phone || SANDBOX_PLACEHOLDER_PHONE,
    postcode: postcode || SANDBOX_PLACEHOLDER_POSTCODE,
  };
}

function toMinorUnits(value: number, field: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw HttpError.badRequest(`${field} must be a positive number`);
  }

  const minor = Math.round(value * 100);
  if (
    !Number.isSafeInteger(minor) ||
    Math.abs(value * 100 - minor) > 1e-6
  ) {
    throw HttpError.badRequest(`${field} can have at most 2 decimal places`);
  }

  return minor;
}

function validateRequestedAmount(amount: number): number {
  const amountMinor = toMinorUnits(amount, 'amount');
  const minMinor = toMinorUnits(env.FUNDING_MIN_AMOUNT, 'FUNDING_MIN_AMOUNT');
  const maxMinor = toMinorUnits(env.FUNDING_MAX_AMOUNT, 'FUNDING_MAX_AMOUNT');

  if (amountMinor < minMinor || amountMinor > maxMinor) {
    throw HttpError.badRequest(
      `amount must be between ${env.FUNDING_MIN_AMOUNT} and ${env.FUNDING_MAX_AMOUNT} ${env.FUNDING_CURRENCY}`,
    );
  }

  return amountMinor;
}

function parseProviderAmount(value: string | number | null): number | null {
  if (value === null) {
    return null;
  }

  const numericValue = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(numericValue)) {
    return null;
  }

  const minor = Math.round(numericValue * 100);
  if (Math.abs(numericValue * 100 - minor) > 1e-6 || !Number.isSafeInteger(minor)) {
    return null;
  }

  return minor;
}

function getReturnUrls(): { successUrl: string; failUrl: string; cancelUrl: string } {
  const baseUrl = env.CLIENT_ORIGIN.replace(/\/+$/, '');
  return {
    successUrl: `${baseUrl}/dashboard/funding?status=success`,
    failUrl: `${baseUrl}/dashboard/funding?status=fail`,
    cancelUrl: `${baseUrl}/dashboard/funding?status=cancel`,
  };
}

function resolveIpnUrl(): string {
  const ipnUrl =
    env.SSLCOMMERZ_IPN_URL ||
    `${env.BETTER_AUTH_URL}/api/v1/funds/sslcommerz/ipn`;
  const requiresPublicHttps =
    env.SSLCOMMERZ_STORE_IS_LIVE || env.NODE_ENV === 'production';

  if (requiresPublicHttps && !isPublicHttpsUrl(ipnUrl)) {
    throw HttpError.serviceUnavailable(
      'SSLCOMMERZ_IPN_URL must be a publicly reachable HTTPS URL in production/live mode. Configure SSLCOMMERZ_IPN_URL or use a public HTTPS BETTER_AUTH_URL.',
    );
  }

  return ipnUrl;
}

function matchesProviderAmountAndCurrency(
  funding: FundingDocument,
  verification: SslCommerzVerificationResult,
  requireAmount: boolean,
): boolean {
  const providerAmountMinor = parseProviderAmount(verification.amount);
  if (requireAmount && providerAmountMinor === null) {
    return false;
  }
  if (providerAmountMinor !== null && providerAmountMinor !== funding.amountMinor) {
    return false;
  }

  if (requireAmount && (!verification.currency || !verification.currencyType)) {
    return false;
  }

  const storedCurrency = funding.currency.toUpperCase();
  if (
    verification.currency &&
    verification.currency.toUpperCase() !== storedCurrency
  ) {
    return false;
  }
  if (
    verification.currencyType &&
    verification.currencyType.toUpperCase() !== storedCurrency
  ) {
    return false;
  }

  if (verification.storeId && verification.storeId !== env.SSLCOMMERZ_STORE_ID) {
    return false;
  }

  return true;
}

function evaluateVerification(
  funding: FundingDocument,
  verification: SslCommerzVerificationResult,
): VerificationOutcome {
  if (verification.apiConnect !== 'DONE') {
    return { kind: 'MISMATCH' };
  }

  if (!verification.transactionId || verification.transactionId !== funding.transactionId) {
    return { kind: 'MISMATCH' };
  }

  const status = verification.status.toUpperCase();

  if (SUCCESS_STATUSES.has(status)) {
    if (verification.transactionCount !== 1) {
      return { kind: 'PENDING' };
    }
    if (!matchesProviderAmountAndCurrency(funding, verification, true)) {
      return { kind: 'MISMATCH' };
    }
    if (verification.riskLevel === '0') {
      return { kind: 'SUCCESS' };
    }
    if (verification.riskLevel === '1') {
      logger.warn(
        { fundingId: funding._id.toHexString(), transactionId: funding.transactionId, riskLevel: verification.riskLevel },
        'SSLCommerz transaction requires risk review; leaving funding transaction pending',
      );
      return { kind: 'PENDING' };
    }
    logger.warn(
      { fundingId: funding._id.toHexString(), transactionId: funding.transactionId, riskLevel: verification.riskLevel },
      'Unknown SSLCommerz risk level; failing closed',
    );
    return { kind: 'MISMATCH' };
  }

  if (FAILED_STATUSES.has(status)) {
    if (verification.transactionCount !== 1) {
      return { kind: 'PENDING' };
    }
    return matchesProviderAmountAndCurrency(funding, verification, false)
      ? { kind: 'FAILED', reason: `Payment provider status: ${status}` }
      : { kind: 'MISMATCH' };
  }

  if (CANCELED_STATUSES.has(status)) {
    if (verification.transactionCount !== 1) {
      return { kind: 'PENDING' };
    }
    return matchesProviderAmountAndCurrency(funding, verification, false)
      ? { kind: 'CANCELED', reason: `Payment provider status: ${status}` }
      : { kind: 'MISMATCH' };
  }

  if (!PENDING_STATUSES.has(status)) {
    logger.warn(
      { fundingId: funding._id.toHexString(), transactionId: funding.transactionId, status },
      'Unrecognized SSLCommerz payment status; leaving funding transaction pending',
    );
  }

  return { kind: 'PENDING' };
}

async function verifyFundingWithGateway(
  funding: FundingDocument,
  valId?: string,
): Promise<SslCommerzVerificationResult> {
  assertPaymentConfigured();

  try {
    if (valId) {
      return await validateSslCommerzPayment(valId);
    }
    return await querySslCommerzTransaction(funding.transactionId);
  } catch (error) {
    logger.error(
      { fundingId: funding._id.toHexString(), transactionId: funding.transactionId },
      'SSLCommerz payment verification failed',
    );
    throw HttpError.serviceUnavailable('Payment verification service unavailable');
  }
}

async function applyVerification(
  funding: FundingDocument,
  verification: SslCommerzVerificationResult,
  valId?: string,
): Promise<AppliedVerification> {
  const outcome = evaluateVerification(funding, verification);

  if (outcome.kind === 'SUCCESS') {
    const now = new Date();
    const updated = await markFundingSuccessful(funding.transactionId, {
      providerTransactionId: verification.providerTransactionId,
      providerValidationId: verification.validationId ?? valId ?? null,
      date: now,
      paidAt: now,
    });

    if (updated) {
      return { status: 'SUCCESS', funding: updated, mismatch: false };
    }

    const latest = await findFundingByTransactionId(funding.transactionId);
    return {
      status: latest?.status ?? funding.status,
      funding: latest ?? funding,
      mismatch: false,
    };
  }

  if (outcome.kind === 'FAILED' || outcome.kind === 'CANCELED') {
    const updated = await markFundingFailed(
      funding.transactionId,
      outcome.kind as TerminalFundingStatus,
      outcome.reason,
    );

    if (updated) {
      return { status: outcome.kind, funding: updated, mismatch: false };
    }

    const latest = await findFundingByTransactionId(funding.transactionId);
    return {
      status: latest?.status ?? funding.status,
      funding: latest ?? funding,
      mismatch: false,
    };
  }

  if (outcome.kind === 'MISMATCH') {
    logger.warn(
      { fundingId: funding._id.toHexString(), transactionId: funding.transactionId },
      'SSLCommerz payment verification mismatch',
    );
    return { status: funding.status, funding, mismatch: true };
  }

  return { status: funding.status, funding, mismatch: false };
}

export async function createFundingForUser(
  user: AuthUser,
  input: CreateFundingInput,
): Promise<CreateFundingResult> {
  const userId = requireUserId(user);
  assertPaymentConfigured();
  const amountMinor = validateRequestedAmount(input.amount);
  const contact = resolvePaymentContact(input);
  const ipnUrl = resolveIpnUrl();
  const returnUrls = getReturnUrls();
  const _id = new ObjectId();
  const transactionId = `FUND-${_id.toHexString()}`;
  const now = new Date();

  const funding: FundingDocument = {
    _id,
    userId,
    userName: user.name,
    amountMinor,
    currency: env.FUNDING_CURRENCY,
    status: 'PENDING',
    provider: 'SSLCOMMERZ',
    transactionId,
    providerTransactionId: null,
    providerValidationId: null,
    date: null,
    paidAt: null,
    failureReason: null,
    createdAt: now,
    updatedAt: now,
  };

  await insertFunding(funding);

  try {
    const result = await initializeSslCommerzPayment({
      amount: amountMinor / 100,
      currency: funding.currency,
      transactionId,
      customer: {
        name: user.name,
        email: user.email,
        district: user.district,
        upazila: user.upazila,
        phone: contact.phone,
        postcode: contact.postcode,
      },
      ...returnUrls,
      ipnUrl,
    });

    return {
      funding: toFundingStatusResponse(funding),
      paymentUrl: result.gatewayPageUrl,
    };
  } catch (error) {
    logger.error(
      { fundingId: _id.toHexString(), transactionId },
      'SSLCommerz payment initialization failed',
    );

    try {
      await markFundingFailed(transactionId, 'FAILED', 'Payment gateway initialization failed');
    } catch {
      logger.error(
        { fundingId: _id.toHexString(), transactionId },
        'Failed to mark funding transaction as failed after gateway initialization error',
      );
    }

    throw HttpError.serviceUnavailable('Payment gateway initialization failed');
  }
}

export async function verifyFundingForUser(
  user: AuthUser,
  input: VerifyFundingInput,
): Promise<VerifyFundingResult> {
  const userId = requireUserId(user);
  const funding = await findFundingForUser(input.transactionId, userId);
  if (!funding) {
    throw HttpError.notFound('Funding transaction not found');
  }

  if (funding.status !== 'PENDING') {
    return { funding: toFundingStatusResponse(funding) };
  }

  const verification = await verifyFundingWithGateway(funding, input.valId);
  const applied = await applyVerification(funding, verification, input.valId);

  if (applied.mismatch) {
    throw HttpError.conflict('CONFLICT', 'Payment verification failed');
  }

  return { funding: toFundingStatusResponse(applied.funding) };
}

export async function processSslCommerzIpn(
  input: SslCommerzIpnInput,
): Promise<IpnProcessingResult> {
  const funding = await findFundingByTransactionId(input.tran_id);
  if (!funding) {
    logger.warn({ transactionId: input.tran_id }, 'Unknown SSLCommerz IPN transaction');
    return { received: true, status: null };
  }

  if (funding.status !== 'PENDING') {
    logger.info(
      { fundingId: funding._id.toHexString(), transactionId: funding.transactionId, status: funding.status },
      'Ignoring SSLCommerz IPN for terminal funding transaction',
    );
    return { received: true, status: funding.status };
  }

  const verification = await verifyFundingWithGateway(funding, input.val_id);
  const applied = await applyVerification(funding, verification, input.val_id);
  return { received: true, status: applied.status };
}

export async function getFundingSummary(): Promise<FundingSummaryResponse> {
  const totalFundingMinor = await sumSuccessfulFundingMinor();
  return { totalFunding: totalFundingMinor / 100 };
}

export async function listSuccessfulFunding(
  query: PaginationQuery,
): Promise<{ items: PublicFundingResponse[]; meta: PaginationMeta }> {
  const total = await countSuccessfulFunds();
  const pagination = resolvePagination(query, total);
  const items = await listSuccessfulFunds({
    skip: pagination.skip,
    limit: pagination.limit,
  });

  return {
    items: items.map(toPublicFundingResponse),
    meta: pagination.meta,
  };
}
