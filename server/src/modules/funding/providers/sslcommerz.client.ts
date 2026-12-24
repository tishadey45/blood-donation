import { createRequire } from 'node:module';
import { env } from '../../../config/env.js';

const require = createRequire(import.meta.url);

type SdkResponse = Record<string, unknown> | Error;

interface SslCommerzSdk {
  init(data: Record<string, unknown>): Promise<SdkResponse>;
}

type SslCommerzPaymentConstructor = new (
  storeId: string,
  storePassword: string,
  live?: boolean,
) => SslCommerzSdk;

const SSLCommerzPayment = require('sslcommerz-lts') as SslCommerzPaymentConstructor;

const VALIDATION_PATH = '/validator/api/validationserverAPI.php';
const TRANSACTION_QUERY_PATH = '/validator/api/merchantTransIDvalidationAPI.php';

export class SslCommerzProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SslCommerzProviderError';
  }
}

export interface SslCommerzInitializePayload {
  amount: number;
  currency: string;
  transactionId: string;
  customer: {
    name: string;
    email: string;
    district: string;
    upazila: string;
    phone: string;
    postcode: string;
  };
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
}

export interface SslCommerzInitializeResult {
  gatewayPageUrl: string;
}

export interface SslCommerzVerificationResult {
  apiConnect: string;
  status: string;
  transactionId: string | null;
  validationId: string | null;
  providerTransactionId: string | null;
  amount: string | number | null;
  currency: string | null;
  currencyType: string | null;
  riskLevel: string | null;
  storeId: string | null;
  transactionCount: number;
}

export function isSslCommerzConfigured(): boolean {
  return Boolean(env.SSLCOMMERZ_STORE_ID && env.SSLCOMMERZ_STORE_PASS);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function asAmount(value: unknown): string | number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }
  return null;
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeSdkResponse(raw: unknown, operation: string): Record<string, unknown> {
  if (raw instanceof Error) {
    throw new SslCommerzProviderError(`SSLCommerz ${operation} request failed`);
  }
  if (!isRecord(raw)) {
    throw new SslCommerzProviderError(`SSLCommerz ${operation} returned an invalid response`);
  }
  return raw;
}

function createSdk(): SslCommerzSdk {
  if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASS) {
    throw new SslCommerzProviderError('SSLCommerz configuration is incomplete');
  }

  return new SSLCommerzPayment(
    env.SSLCOMMERZ_STORE_ID,
    env.SSLCOMMERZ_STORE_PASS,
    env.SSLCOMMERZ_STORE_IS_LIVE,
  );
}

function getValidatorApiBaseUrl(): string {
  return env.SSLCOMMERZ_STORE_IS_LIVE
    ? 'https://securepay.sslcommerz.com'
    : 'https://sandbox.sslcommerz.com';
}

async function fetchValidatorApi(
  path: string,
  params: Record<string, string>,
): Promise<Record<string, unknown>> {
  if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASS) {
    throw new SslCommerzProviderError('SSLCommerz configuration is incomplete');
  }

  const url = new URL(`${getValidatorApiBaseUrl()}${path}`);
  url.searchParams.set('store_id', env.SSLCOMMERZ_STORE_ID);
  url.searchParams.set('store_passwd', env.SSLCOMMERZ_STORE_PASS);
  url.searchParams.set('format', 'json');
  url.searchParams.set('v', '1');
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch {
    throw new SslCommerzProviderError('SSLCommerz request failed');
  }

  if (!response.ok) {
    throw new SslCommerzProviderError(
      `SSLCommerz request failed with HTTP status ${response.status}`,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new SslCommerzProviderError('SSLCommerz returned an invalid JSON response');
  }

  if (!isRecord(payload)) {
    throw new SslCommerzProviderError('SSLCommerz returned an invalid response');
  }

  return payload;
}

function requireApiConnect(payload: Record<string, unknown>): string {
  const apiConnect = (asString(payload.APIConnect) ?? '').toUpperCase();
  if (apiConnect !== 'DONE') {
    throw new SslCommerzProviderError('SSLCommerz API connection failed');
  }
  return apiConnect;
}

function normalizeValidationResponse(
  payload: Record<string, unknown>,
): SslCommerzVerificationResult {
  const apiConnect = requireApiConnect(payload);

  return {
    apiConnect,
    status: (asString(payload.status) ?? '').toUpperCase(),
    transactionId: asString(payload.tran_id),
    validationId: asString(payload.val_id),
    providerTransactionId: asString(payload.bank_tran_id),
    amount: asAmount(payload.amount),
    currency: asString(payload.currency),
    currencyType: asString(payload.currency_type),
    riskLevel: asString(payload.risk_level),
    storeId: asString(payload.store_id),
    transactionCount: 1,
  };
}

function parseTransactionCount(value: unknown): number {
  const count =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;

  if (!Number.isInteger(count) || count < 0) {
    throw new SslCommerzProviderError('SSLCommerz returned an invalid transaction count');
  }

  return count;
}

function normalizeQueryResponse(
  payload: Record<string, unknown>,
  requestedTransactionId: string,
): SslCommerzVerificationResult {
  const apiConnect = requireApiConnect(payload);
  const transactionCount = parseTransactionCount(payload.no_of_trans_found);
  const elements = payload.element;

  if (transactionCount === 0) {
    if (elements !== undefined && (!Array.isArray(elements) || elements.length !== 0)) {
      throw new SslCommerzProviderError('SSLCommerz returned inconsistent transaction results');
    }

    return {
      apiConnect,
      status: 'PENDING',
      transactionId: requestedTransactionId,
      validationId: null,
      providerTransactionId: null,
      amount: null,
      currency: null,
      currencyType: null,
      riskLevel: null,
      storeId: null,
      transactionCount: 0,
    };
  }

  if (!Array.isArray(elements) || elements.length !== transactionCount) {
    throw new SslCommerzProviderError('SSLCommerz returned inconsistent transaction results');
  }

  if (transactionCount > 1) {
    return {
      apiConnect,
      status: 'PENDING',
      transactionId: requestedTransactionId,
      validationId: null,
      providerTransactionId: null,
      amount: null,
      currency: null,
      currencyType: null,
      riskLevel: null,
      storeId: null,
      transactionCount,
    };
  }

  const element = elements[0];
  if (!isRecord(element)) {
    throw new SslCommerzProviderError('SSLCommerz returned an invalid transaction result');
  }

  return {
    apiConnect,
    status: (asString(element.status) ?? '').toUpperCase(),
    transactionId: asString(element.tran_id),
    validationId: asString(element.val_id),
    providerTransactionId: asString(element.bank_tran_id),
    amount: asAmount(element.amount),
    currency: asString(element.currency),
    currencyType: asString(element.currency_type),
    riskLevel: asString(element.risk_level),
    storeId: asString(element.store_id ?? payload.store_id),
    transactionCount: 1,
  };
}

export async function initializeSslCommerzPayment(
  payload: SslCommerzInitializePayload,
): Promise<SslCommerzInitializeResult> {
  const sdk = createSdk();
  const response = normalizeSdkResponse(
    await sdk.init({
      total_amount: payload.amount.toFixed(2),
      currency: payload.currency,
      tran_id: payload.transactionId,
      success_url: payload.successUrl,
      fail_url: payload.failUrl,
      cancel_url: payload.cancelUrl,
      ipn_url: payload.ipnUrl,
      shipping_method: 'NO',
      num_of_item: 1,
      product_name: 'Blood Donation Fund',
      productcategory: 'Donation',
      product_category: 'Donation',
      product_profile: 'general',
      cus_name: payload.customer.name,
      cus_email: payload.customer.email,
      cus_add1: payload.customer.district || payload.customer.upazila || 'Bangladesh',
      cus_add2: payload.customer.upazila || '',
      cus_city: payload.customer.district || 'Dhaka',
      cus_state: payload.customer.district || 'Dhaka',
      cus_postcode: payload.customer.postcode,
      cus_country: 'Bangladesh',
      cus_phone: payload.customer.phone,
      ship_name: payload.customer.name,
      ship_add1: payload.customer.district || 'Bangladesh',
      ship_add2: payload.customer.upazila || '',
      ship_city: payload.customer.district || 'Dhaka',
      ship_state: payload.customer.district || 'Dhaka',
      ship_postcode: payload.customer.postcode,
      ship_country: 'Bangladesh',
      value_a: payload.transactionId,
    }),
    'initialization',
  );

  const gatewayPageUrl = asString(response.GatewayPageURL);
  if (!gatewayPageUrl || !isHttpsUrl(gatewayPageUrl)) {
    throw new SslCommerzProviderError(
      'SSLCommerz initialization did not return a valid GatewayPageURL',
    );
  }

  return { gatewayPageUrl };
}

export async function validateSslCommerzPayment(
  valId: string,
): Promise<SslCommerzVerificationResult> {
  const payload = await fetchValidatorApi(VALIDATION_PATH, { val_id: valId });
  return normalizeValidationResponse(payload);
}

export async function querySslCommerzTransaction(
  transactionId: string,
): Promise<SslCommerzVerificationResult> {
  const payload = await fetchValidatorApi(TRANSACTION_QUERY_PATH, {
    tran_id: transactionId,
  });
  return normalizeQueryResponse(payload, transactionId);
}
