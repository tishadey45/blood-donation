import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  ApiError,
  listAdminUsers,
  updateAdminUserRole,
  updateAdminUserStatus,
} from "../src/lib/api.ts";

const originalFetch = globalThis.fetch;

const sampleUser = {
  id: "507f1f77bcf86cd799439011",
  name: "Test User",
  email: "test@example.com",
  avatar: null,
  role: "DONOR",
  status: "ACTIVE",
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

test("listAdminUsers sends pagination and status query with Bearer auth and preserves meta", async () => {
  const calls = mockFetch({
    data: [sampleUser],
    meta: { page: 2, pageSize: 20, total: 41 },
  });

  const result = await listAdminUsers("jwt-token", {
    page: 2,
    pageSize: 20,
    status: "ACTIVE",
  });

  assert.equal(
    calls[0].url,
    "/api/v1/admin/users?page=2&pageSize=20&status=ACTIVE",
  );
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.deepEqual(result, {
    items: [sampleUser],
    meta: { page: 2, pageSize: 20, total: 41 },
  });
});

test("updateAdminUserStatus sends PATCH with the correct status body", async () => {
  const calls = mockFetch({
    data: { user: { ...sampleUser, status: "BLOCKED" } },
  });

  const result = await updateAdminUserStatus("jwt-token", sampleUser.id, "BLOCKED");

  assert.equal(calls[0].method, "PATCH");
  assert.equal(
    calls[0].url,
    `/api/v1/admin/users/${sampleUser.id}/status`,
  );
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.deepEqual(calls[0].body, { status: "BLOCKED" });
  assert.equal(result.status, "BLOCKED");
});

test("updateAdminUserRole sends PATCH with the correct role body", async () => {
  const calls = mockFetch({
    data: { user: { ...sampleUser, role: "ADMIN" } },
  });

  const result = await updateAdminUserRole("jwt-token", sampleUser.id, "ADMIN");

  assert.equal(calls[0].method, "PATCH");
  assert.equal(calls[0].url, `/api/v1/admin/users/${sampleUser.id}/role`);
  assert.equal(calls[0].authorization, "Bearer jwt-token");
  assert.deepEqual(calls[0].body, { role: "ADMIN" });
  assert.equal(result.role, "ADMIN");
});

test("admin user helpers surface API errors safely", async () => {
  mockFetch(
    {
      error: {
        code: "CONFLICT",
        message: "Cannot block the last active admin",
      },
      requestId: "req-1",
    },
    409,
  );

  await assert.rejects(
    () => updateAdminUserStatus("jwt-token", sampleUser.id, "BLOCKED"),
    (error) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.code === "CONFLICT" &&
      error.message === "Cannot block the last active admin",
  );
});
