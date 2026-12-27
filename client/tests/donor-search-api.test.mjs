import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError, searchPublicDonors } from "../src/lib/api.ts";

const originalFetch = globalThis.fetch;

const sampleDonor = {
  id: "507f1f77bcf86cd799439011",
  name: "Alice Donor",
  avatar: "https://example.com/alice.png",
  bloodGroup: "O+",
  district: "Dhaka",
  upazila: "Savar",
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
      body: init.body ?? null,
    });
    return new Response(JSON.stringify(responseBody), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  };
  return calls;
}

test("searchPublicDonors sends all filters and pagination without Authorization", async () => {
  const calls = mockFetch({
    data: [sampleDonor],
    meta: { page: 2, pageSize: 9, total: 10 },
  });

  const result = await searchPublicDonors({
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Savar",
    page: 2,
    pageSize: 9,
  });

  assert.equal(
    calls[0].url,
    "/api/v1/donors/search?bloodGroup=O%2B&district=Dhaka&upazila=Savar&page=2&pageSize=9",
  );
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].authorization, null);
  assert.equal(calls[0].body, null);
  assert.deepEqual(result, {
    items: [sampleDonor],
    meta: { page: 2, pageSize: 9, total: 10 },
  });
});

test("searchPublicDonors supports a blood-group-only search", async () => {
  const calls = mockFetch({
    data: [sampleDonor],
    meta: { page: 1, pageSize: 9, total: 1 },
  });

  const result = await searchPublicDonors({ bloodGroup: "AB-" });

  assert.equal(calls[0].url, "/api/v1/donors/search?bloodGroup=AB-");
  assert.equal(calls[0].authorization, null);
  assert.deepEqual(result.items, [sampleDonor]);
});

test("searchPublicDonors trims location fields and omits empty query parameters", async () => {
  const calls = mockFetch({
    data: [],
    meta: { page: 1, pageSize: 9, total: 0 },
  });

  await searchPublicDonors({
    district: "  Dhaka  ",
    upazila: "   ",
    page: 1,
    pageSize: 9,
  });

  assert.equal(
    calls[0].url,
    "/api/v1/donors/search?district=Dhaka&page=1&pageSize=9",
  );
});

test("searchPublicDonors surfaces API errors", async () => {
  mockFetch(
    {
      error: { code: "VALIDATION_ERROR", message: "Invalid search query" },
      requestId: "req-donor-search-1",
    },
    400,
  );

  await assert.rejects(
    () => searchPublicDonors({}),
    (error) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.code === "VALIDATION_ERROR",
  );
});
