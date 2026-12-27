import assert from "node:assert/strict";
import test from "node:test";
import {
  getAdminUsersPageForFilterChange,
  normalizeAdminUsersPage,
} from "../src/lib/admin-user-pagination.ts";

test("filter changes reset to page 1", () => {
  assert.equal(getAdminUsersPageForFilterChange(), 1);
});

test("last-page mutation moves to the previous valid page", () => {
  assert.deepEqual(
    normalizeAdminUsersPage({ page: 2, pageSize: 20, total: 20, itemCount: 0 }),
    { page: 1, needsRefetch: true, isEmpty: false },
  );
  assert.deepEqual(
    normalizeAdminUsersPage({ page: 3, pageSize: 20, total: 40, itemCount: 0 }),
    { page: 2, needsRefetch: true, isEmpty: false },
  );
});

test("normal pages and empty results behave correctly", () => {
  assert.deepEqual(
    normalizeAdminUsersPage({ page: 2, pageSize: 20, total: 40, itemCount: 20 }),
    { page: 2, needsRefetch: false, isEmpty: false },
  );
  assert.deepEqual(
    normalizeAdminUsersPage({ page: 1, pageSize: 20, total: 0, itemCount: 0 }),
    { page: 1, needsRefetch: false, isEmpty: true },
  );
  assert.deepEqual(
    normalizeAdminUsersPage({ page: 2, pageSize: 20, total: 0, itemCount: 0 }),
    { page: 2, needsRefetch: false, isEmpty: true },
  );
});

test("an empty non-final page does not trigger an infinite refetch loop", () => {
  assert.deepEqual(
    normalizeAdminUsersPage({ page: 2, pageSize: 20, total: 30, itemCount: 0 }),
    { page: 2, needsRefetch: false, isEmpty: true },
  );
});
