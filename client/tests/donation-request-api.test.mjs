import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  ApiError,
  confirmDonationRequest,
  createDonationRequest,
  deleteDonationRequest,
  getDonationRequest,
  listDonationRequests,
  listPublicDonationRequests,
  updateDonationRequest,
  updateDonationRequestStatus,
} from "../src/lib/api.ts";

const originalFetch = globalThis.fetch;

const sampleRequest = {
  id: "507f1f77bcf86cd799439011",
  requesterId: "507f1f77bcf86cd799439012",
  requesterName: "Requester",
  requesterEmail: "requester@example.com",
  recipientName: "Recipient",
  recipientDistrict: "Dhaka",
  recipientUpazila: "Savar",
  hospitalName: "Hospital",
  fullAddress: "Address",
  bloodGroup: "O+",
  donationDate: "2026-12-31",
  donationTime: "10:00",
  requestMessage: "Need blood",
  status: "pending",
  donatedByUserId: null,
  donatedByName: null,
  donatedByEmail: null,
  donatedAt: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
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
      body: init.body ? JSON.parse(String(init.body)) : null,
    });
    return new Response(JSON.stringify(responseBody), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  };
  return calls;
}

test("listDonationRequests sends query parameters and preserves pagination meta", async () => {
  const calls = mockFetch({
    data: [sampleRequest],
    meta: { page: 1, pageSize: 3, total: 1 },
  });

  const result = await listDonationRequests("jwt-token", {
    page: 1,
    pageSize: 3,
    status: "pending",
  });

  assert.equal(
    calls[0].url,
    "/api/v1/donation-requests?page=1&pageSize=3&status=pending",
  );
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.deepEqual(result, {
    items: [sampleRequest],
    meta: { page: 1, pageSize: 3, total: 1 },
  });
});

test("listPublicDonationRequests sends pagination query without Authorization and preserves meta", async () => {
  const publicRequest = {
    id: "507f1f77bcf86cd799439011",
    recipientName: "Recipient",
    recipientDistrict: "Dhaka",
    recipientUpazila: "Savar",
    bloodGroup: "O+",
    donationDate: "2026-12-31",
    donationTime: "10:00",
  };
  const calls = mockFetch({
    data: [publicRequest],
    meta: { page: 2, pageSize: 9, total: 11 },
  });

  const result = await listPublicDonationRequests({ page: 2, pageSize: 9 });

  assert.equal(
    calls[0].url,
    "/api/v1/donation-requests/public?page=2&pageSize=9",
  );
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].authorization, null);
  assert.deepEqual(result, {
    items: [publicRequest],
    meta: { page: 2, pageSize: 9, total: 11 },
  });
});

test("listPublicDonationRequests surfaces API errors safely", async () => {
  mockFetch(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to load pending donation requests right now.",
      },
      requestId: "req-public-1",
    },
    500,
  );

  await assert.rejects(
    () => listPublicDonationRequests({ page: 1, pageSize: 9 }),
    (error) =>
      error instanceof ApiError &&
      error.status === 500 &&
      error.code === "INTERNAL_ERROR",
  );
});

test("createDonationRequest sends POST with only the nine allowed fields", async () => {
  const input = {
    recipientName: "Recipient",
    recipientDistrict: "Dhaka",
    recipientUpazila: "Savar",
    hospitalName: "Hospital",
    fullAddress: "Address",
    bloodGroup: "O+",
    donationDate: "2026-12-31",
    donationTime: "10:00",
    requestMessage: "Need blood",
  };
  const calls = mockFetch({
    data: { request: { ...sampleRequest, ...input, status: "pending" } },
  });

  const result = await createDonationRequest("jwt-token", input);

  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].url, "/api/v1/donation-requests");
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.deepEqual(calls[0].body, input);
  assert.deepEqual(Object.keys(calls[0].body).sort(), [
    "bloodGroup",
    "donationDate",
    "donationTime",
    "fullAddress",
    "hospitalName",
    "recipientDistrict",
    "recipientName",
    "recipientUpazila",
    "requestMessage",
  ]);
  assert.equal(result.status, "pending");
});

test("createDonationRequest surfaces FORBIDDEN errors safely", async () => {
  mockFetch(
    {
      error: { code: "FORBIDDEN", message: "Only donors can create donation requests" },
      requestId: "req-2",
    },
    403,
  );

  await assert.rejects(
    () =>
      createDonationRequest("jwt-token", {
        recipientName: "Recipient",
        recipientDistrict: "Dhaka",
        recipientUpazila: "Savar",
        hospitalName: "Hospital",
        fullAddress: "Address",
        bloodGroup: "O+",
        donationDate: "2026-12-31",
        donationTime: "10:00",
        requestMessage: "Need blood",
      }),
    (error) => error instanceof ApiError && error.status === 403 && error.code === "FORBIDDEN",
  );
});

test("getDonationRequest returns the request from the data envelope", async () => {
  const calls = mockFetch({ data: { request: sampleRequest } });
  const result = await getDonationRequest("jwt-token", sampleRequest.id);
  assert.equal(calls[0].url, `/api/v1/donation-requests/${sampleRequest.id}`);
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.deepEqual(result, sampleRequest);
});

test("updateDonationRequest sends only editable fields via PATCH", async () => {
  const input = {
    recipientName: "Updated Recipient",
    recipientDistrict: "Dhaka",
    recipientUpazila: "Dhamrai",
    hospitalName: "Updated Hospital",
    fullAddress: "Updated Address",
    bloodGroup: "AB-",
    donationDate: "2027-01-02",
    donationTime: "11:30",
    requestMessage: "Updated message",
  };
  const calls = mockFetch({
    data: { request: { ...sampleRequest, ...input } },
  });

  const result = await updateDonationRequest("jwt-token", sampleRequest.id, input);

  assert.equal(calls[0].method, "PATCH");
  assert.equal(calls[0].url, `/api/v1/donation-requests/${sampleRequest.id}`);
  assert.deepEqual(calls[0].body, input);
  assert.equal(result.recipientName, "Updated Recipient");
});

test("deleteDonationRequest calls DELETE and returns the deleted id", async () => {
  const calls = mockFetch({ data: { id: sampleRequest.id } });
  const result = await deleteDonationRequest("jwt-token", sampleRequest.id);
  assert.equal(calls[0].method, "DELETE");
  assert.deepEqual(result, { id: sampleRequest.id });
});

test("updateDonationRequestStatus sends only done/canceled status", async () => {
  const calls = mockFetch({
    data: { request: { ...sampleRequest, status: "done" } },
  });

  const result = await updateDonationRequestStatus(
    "jwt-token",
    sampleRequest.id,
    "done",
  );

  assert.equal(calls[0].method, "PATCH");
  assert.equal(calls[0].url, `/api/v1/donation-requests/${sampleRequest.id}/status`);
  assert.deepEqual(calls[0].body, { status: "done" });
  assert.equal(result.status, "done");
});

test("confirmDonationRequest sends PATCH with Bearer token and an empty JSON body", async () => {
  const confirmedRequest = {
    ...sampleRequest,
    status: "inprogress",
    donatedByUserId: "507f1f77bcf86cd799439013",
    donatedByName: "Donor",
    donatedByEmail: "donor@example.com",
    donatedAt: "2026-12-27T00:00:00.000Z",
  };
  const calls = mockFetch({ data: { request: confirmedRequest } });

  const result = await confirmDonationRequest("jwt-token", sampleRequest.id);

  assert.equal(
    calls[0].url,
    `/api/v1/donation-requests/${sampleRequest.id}/confirm`,
  );
  assert.equal(calls[0].method, "PATCH");
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.deepEqual(calls[0].body, {});
  assert.deepEqual(Object.keys(calls[0].body), []);
  assert.deepEqual(result, confirmedRequest);
});

test("confirmDonationRequest surfaces validation and state transition errors", async () => {
  mockFetch(
    {
      error: {
        code: "INVALID_STATE_TRANSITION",
        message: "Only pending donation requests can be confirmed",
      },
      requestId: "req-confirm-1",
    },
    409,
  );

  await assert.rejects(
    () => confirmDonationRequest("jwt-token", sampleRequest.id),
    (error) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.code === "INVALID_STATE_TRANSITION",
  );

  mockFetch(
    {
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request body",
      },
      requestId: "req-confirm-2",
    },
    400,
  );

  await assert.rejects(
    () => confirmDonationRequest("jwt-token", sampleRequest.id),
    (error) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.code === "VALIDATION_ERROR",
  );
});

test("donation request helpers surface ApiError from backend error envelopes", async () => {
  mockFetch(
    {
      error: {
        code: "INVALID_STATE_TRANSITION",
        message: "Only inprogress donation requests can be updated",
      },
      requestId: "req-1",
    },
    409,
  );

  await assert.rejects(
    () => updateDonationRequestStatus("jwt-token", sampleRequest.id, "canceled"),
    (error) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.code === "INVALID_STATE_TRANSITION",
  );
});
