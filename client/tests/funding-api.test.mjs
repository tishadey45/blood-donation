import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  ApiError,
  createFunding,
  getFundingSummary,
  listFunds,
  verifyFunding,
} from "../src/lib/api.ts";

const originalFetch = globalThis.fetch;

const sampleFunding = {
  id: "507f1f77bcf86cd799439011",
  userName: "Ayesha Rahman",
  amount: 100,
  date: "2026-12-27T00:00:00.000Z",
};

const sampleStatus = {
  id: "507f1f77bcf86cd799439011",
  transactionId: "FUND-507f1f77bcf86cd799439011",
  amount: 100,
  currency: "BDT",
  status: "PENDING",
  date: null,
};

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function mockFetch(responseBody, status = 200) {
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const headers = new Headers(init.headers);
    calls.push({
      url: String(input),
      method: init.method ?? "GET",
      authorization: headers.get("Authorization"),
      contentType: headers.get("Content-Type"),
      body: init.body ? JSON.parse(String(init.body)) : null,
    });
    return new Response(JSON.stringify(responseBody), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  };
  return calls;
}

test("listFunds sends pagination query with Bearer token and preserves meta", async () => {
  const calls = mockFetch({
    data: [sampleFunding],
    meta: { page: 2, pageSize: 10, total: 11 },
  });

  const result = await listFunds("jwt-token", { page: 2, pageSize: 10 });

  assert.equal(calls[0].url, "/api/v1/funds?page=2&pageSize=10");
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.deepEqual(result, {
    items: [sampleFunding],
    meta: { page: 2, pageSize: 10, total: 11 },
  });
});

test("getFundingSummary uses the authenticated summary endpoint", async () => {
  const calls = mockFetch({ data: { totalFunding: 300.5 } });

  const result = await getFundingSummary("jwt-token");

  assert.equal(calls[0].url, "/api/v1/funds/summary");
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.deepEqual(result, { totalFunding: 300.5 });
});

test("createFunding posts amount and optional contact fields without identity or status", async () => {
  const calls = mockFetch({
    data: {
      funding: sampleStatus,
      paymentUrl: "https://sandbox.sslcommerz.com/gwprocess/v4/api.php?sessionkey=test",
    },
  });

  const result = await createFunding("jwt-token", {
    amount: 100,
    phone: " 01712345678 ",
    postcode: " 1207 ",
  });

  assert.equal(calls[0].url, "/api/v1/funds/give");
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.equal(calls[0].contentType, "application/json");
  assert.deepEqual(calls[0].body, {
    amount: 100,
    phone: "01712345678",
    postcode: "1207",
  });
  assert.deepEqual(Object.keys(calls[0].body).sort(), ["amount", "phone", "postcode"]);
  assert.equal(typeof calls[0].body.amount, "number");
  assert.deepEqual(result, {
    funding: sampleStatus,
    paymentUrl: "https://sandbox.sslcommerz.com/gwprocess/v4/api.php?sessionkey=test",
  });
});

test("createFunding omits empty optional contact fields", async () => {
  const calls = mockFetch({
    data: {
      funding: sampleStatus,
      paymentUrl: "https://sandbox.sslcommerz.com/gwprocess/v4/api.php?sessionkey=test",
    },
  });

  await createFunding("jwt-token", { amount: 12.5, phone: " ", postcode: "" });

  assert.deepEqual(calls[0].body, { amount: 12.5 });
});

test("verifyFunding posts transaction ID and optional valId and unwraps funding", async () => {
  const verified = {
    ...sampleStatus,
    status: "SUCCESS",
    date: "2026-12-27T00:00:00.000Z",
  };
  const calls = mockFetch({ data: { funding: verified } });

  const result = await verifyFunding("jwt-token", {
    transactionId: "FUND-1",
    valId: "val-1",
  });

  assert.equal(calls[0].url, "/api/v1/funds/verify");
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.deepEqual(calls[0].body, { transactionId: "FUND-1", valId: "val-1" });
  assert.deepEqual(result, verified);
});

test("verifyFunding omits absent valId", async () => {
  const calls = mockFetch({ data: { funding: sampleStatus } });

  await verifyFunding("jwt-token", { transactionId: "FUND-1" });

  assert.deepEqual(calls[0].body, { transactionId: "FUND-1" });
});

test("funding helpers surface backend API errors", async () => {
  mockFetch(
    {
      error: { code: "SERVICE_UNAVAILABLE", message: "Payment gateway unavailable" },
      requestId: "req-funding-1",
    },
    503,
  );

  await assert.rejects(
    () => createFunding("jwt-token", { amount: 100 }),
    (error) =>
      error instanceof ApiError &&
      error.status === 503 &&
      error.code === "SERVICE_UNAVAILABLE",
  );

  mockFetch(
    {
      error: { code: "CONFLICT", message: "Payment verification failed" },
      requestId: "req-funding-2",
    },
    409,
  );

  await assert.rejects(
    () => verifyFunding("jwt-token", { transactionId: "FUND-1" }),
    (error) => error instanceof ApiError && error.status === 409 && error.code === "CONFLICT",
  );
});
