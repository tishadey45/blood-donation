import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  querySslCommerzTransaction,
  validateSslCommerzPayment,
} from '../src/modules/funding/providers/sslcommerz.client.js';

const envState = vi.hoisted(() => ({
  SSLCOMMERZ_STORE_ID: 'test-store-id' as string | undefined,
  SSLCOMMERZ_STORE_PASS: 'test-store-pass' as string | undefined,
  SSLCOMMERZ_STORE_IS_LIVE: false,
}));

vi.mock('../src/config/env.js', () => ({
  env: envState,
}));

function jsonResponse(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

const validationResponse = (overrides: Record<string, unknown> = {}) => ({
  APIConnect: 'DONE',
  status: 'VALID',
  tran_id: 'FUND-1',
  val_id: 'val-1',
  amount: '100.00',
  currency: 'BDT',
  currency_type: 'BDT',
  risk_level: '0',
  bank_tran_id: 'bank-1',
  ...overrides,
});

const queryResponse = (overrides: Record<string, unknown> = {}) => ({
  APIConnect: 'DONE',
  no_of_trans_found: 1,
  element: [
    {
      status: 'VALID',
      tran_id: 'FUND-1',
      val_id: 'val-1',
      amount: '100.00',
      currency: 'BDT',
      currency_type: 'BDT',
      risk_level: '0',
      bank_tran_id: 'bank-1',
    },
  ],
  ...overrides,
});

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  envState.SSLCOMMERZ_STORE_ID = 'test-store-id';
  envState.SSLCOMMERZ_STORE_PASS = 'test-store-pass';
  envState.SSLCOMMERZ_STORE_IS_LIVE = false;
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('SSLCommerz official REST validator client', () => {
  it('calls order validation with GET, the documented sandbox endpoint, and required query parameters', async () => {
    fetchMock.mockResolvedValue(jsonResponse(validationResponse()));

    const result = await validateSslCommerzPayment('val-1');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    const requestUrl = new URL(String(url));
    expect(requestUrl.origin).toBe('https://sandbox.sslcommerz.com');
    expect(requestUrl.pathname).toBe('/validator/api/validationserverAPI.php');
    expect(requestUrl.searchParams.get('val_id')).toBe('val-1');
    expect(requestUrl.searchParams.get('store_id')).toBe('test-store-id');
    expect(requestUrl.searchParams.get('store_passwd')).toBe('test-store-pass');
    expect(requestUrl.searchParams.get('format')).toBe('json');
    expect(requestUrl.searchParams.get('v')).toBe('1');
    expect(init).toMatchObject({ method: 'GET' });

    expect(result).toEqual({
      apiConnect: 'DONE',
      status: 'VALID',
      transactionId: 'FUND-1',
      validationId: 'val-1',
      providerTransactionId: 'bank-1',
      amount: '100.00',
      currency: 'BDT',
      currencyType: 'BDT',
      riskLevel: '0',
      storeId: null,
      transactionCount: 1,
    });
  });

  it('uses the live securepay endpoint when live mode is enabled', async () => {
    envState.SSLCOMMERZ_STORE_IS_LIVE = true;
    fetchMock.mockResolvedValue(jsonResponse(validationResponse()));

    await validateSslCommerzPayment('val-1');

    const [url, init] = fetchMock.mock.calls[0];
    expect(new URL(String(url)).origin).toBe('https://securepay.sslcommerz.com');
    expect(init).toMatchObject({ method: 'GET' });
  });

  it('calls transaction query with GET, the documented endpoint, and tran_id parameter', async () => {
    fetchMock.mockResolvedValue(jsonResponse(queryResponse()));

    const result = await querySslCommerzTransaction('FUND-1');

    const [url, init] = fetchMock.mock.calls[0];
    const requestUrl = new URL(String(url));
    expect(requestUrl.origin).toBe('https://sandbox.sslcommerz.com');
    expect(requestUrl.pathname).toBe('/validator/api/merchantTransIDvalidationAPI.php');
    expect(requestUrl.searchParams.get('tran_id')).toBe('FUND-1');
    expect(requestUrl.searchParams.get('store_id')).toBe('test-store-id');
    expect(requestUrl.searchParams.get('store_passwd')).toBe('test-store-pass');
    expect(requestUrl.searchParams.get('format')).toBe('json');
    expect(init).toMatchObject({ method: 'GET' });
    expect(result).toMatchObject({
      status: 'VALID',
      transactionId: 'FUND-1',
      validationId: 'val-1',
      providerTransactionId: 'bank-1',
      amount: '100.00',
      currency: 'BDT',
      currencyType: 'BDT',
      riskLevel: '0',
      transactionCount: 1,
    });
  });

  it.each(['VALID', 'VALIDATED'])('normalizes %s validation responses', async (status) => {
    fetchMock.mockResolvedValue(jsonResponse(validationResponse({ status })));

    const result = await validateSslCommerzPayment('val-1');

    expect(result.status).toBe(status);
    expect(result.transactionCount).toBe(1);
  });

  it.each([['0'], ['1'], ['unknown']])('preserves risk_level %s for service-level handling', async (riskLevel) => {
    fetchMock.mockResolvedValue(jsonResponse(validationResponse({ risk_level: riskLevel })));

    const result = await validateSslCommerzPayment('val-1');

    expect(result.riskLevel).toBe(riskLevel);
  });

  it('rejects APIConnect failures for validation and query without exposing credentials', async () => {
    for (const responseBody of [{ APIConnect: 'FAILED' }, { APIConnect: 'INACTIVE' }, {}]) {
      fetchMock.mockResolvedValueOnce(jsonResponse(responseBody));
      await expect(validateSslCommerzPayment('val-1')).rejects.toThrow(
        'SSLCommerz API connection failed',
      );
    }

    fetchMock.mockResolvedValueOnce(jsonResponse({ APIConnect: 'FAILED' }));
    await expect(querySslCommerzTransaction('FUND-1')).rejects.toThrow(
      'SSLCommerz API connection failed',
    );
  });

  it('returns pending results for empty and multiple transaction query results', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ APIConnect: 'DONE', no_of_trans_found: 0, element: [] }),
    );
    const empty = await querySslCommerzTransaction('FUND-EMPTY');
    expect(empty.status).toBe('PENDING');
    expect(empty.transactionId).toBe('FUND-EMPTY');
    expect(empty.transactionCount).toBe(0);

    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        APIConnect: 'DONE',
        no_of_trans_found: 2,
        element: [
          { status: 'VALID', tran_id: 'FUND-MULTI', amount: '1.00', currency: 'BDT', currency_type: 'BDT', risk_level: '0' },
          { status: 'FAILED', tran_id: 'FUND-MULTI', amount: '1.00', currency: 'BDT', currency_type: 'BDT', risk_level: '0' },
        ],
      }),
    );
    const multiple = await querySslCommerzTransaction('FUND-MULTI');
    expect(multiple.status).toBe('PENDING');
    expect(multiple.transactionId).toBe('FUND-MULTI');
    expect(multiple.transactionCount).toBe(2);
  });

  it('rejects malformed query results and inconsistent transaction counts', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ APIConnect: 'DONE', no_of_trans_found: 2, element: [] }),
    );
    await expect(querySslCommerzTransaction('FUND-1')).rejects.toThrow(
      'SSLCommerz returned inconsistent transaction results',
    );

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ APIConnect: 'DONE', no_of_trans_found: 'abc', element: [] }),
    );
    await expect(querySslCommerzTransaction('FUND-1')).rejects.toThrow(
      'SSLCommerz returned an invalid transaction count',
    );

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ APIConnect: 'DONE', no_of_trans_found: 1, element: [null] }),
    );
    await expect(querySslCommerzTransaction('FUND-1')).rejects.toThrow(
      'SSLCommerz returned an invalid transaction result',
    );
  });

  it('handles HTTP, non-JSON, network, and non-object responses safely', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, { ok: false, status: 502 }));
    await expect(validateSslCommerzPayment('val-1')).rejects.toThrow(
      'SSLCommerz request failed with HTTP status 502',
    );

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: vi.fn().mockRejectedValue(new SyntaxError('bad json')),
    } as unknown as Response);
    await expect(validateSslCommerzPayment('val-1')).rejects.toThrow(
      'SSLCommerz returned an invalid JSON response',
    );

    fetchMock.mockResolvedValueOnce(jsonResponse([1, 2, 3]));
    await expect(validateSslCommerzPayment('val-1')).rejects.toThrow(
      'SSLCommerz returned an invalid response',
    );
  });

  it('does not expose credentials or complete URLs in network error messages', async () => {
    const secretUrl = 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php?store_passwd=test-store-pass';
    fetchMock.mockRejectedValue(new Error(`connect ECONNREFUSED ${secretUrl}`));

    let caught: unknown;
    try {
      await validateSslCommerzPayment('val-1');
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(Error);
    const message = (caught as Error).message;
    expect(message).toBe('SSLCommerz request failed');
    expect(message).not.toContain('test-store-pass');
    expect(message).not.toContain(secretUrl);
  });
});
