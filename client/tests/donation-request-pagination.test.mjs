import assert from "node:assert/strict";
import test from "node:test";
import { normalizePageAfterRefresh } from "../src/lib/donation-request-pagination.ts";

test("deleting the only item on page 2 moves to page 1", () => {
  assert.deepEqual(
    normalizePageAfterRefresh({ page: 2, pageSize: 10, total: 10, itemCount: 0 }),
    { page: 1, needsRefetch: true, isEmpty: false },
  );
});

test("deleting the last item on the final page moves to the new final page", () => {
  assert.deepEqual(
    normalizePageAfterRefresh({ page: 3, pageSize: 10, total: 20, itemCount: 0 }),
    { page: 2, needsRefetch: true, isEmpty: false },
  );
  assert.deepEqual(
    normalizePageAfterRefresh({ page: 2, pageSize: 3, total: 3, itemCount: 0 }),
    { page: 1, needsRefetch: true, isEmpty: false },
  );
});

test("deleting the final remaining request overall shows an empty result without refetching", () => {
  assert.deepEqual(
    normalizePageAfterRefresh({ page: 1, pageSize: 10, total: 0, itemCount: 0 }),
    { page: 1, needsRefetch: false, isEmpty: true },
  );
  assert.deepEqual(
    normalizePageAfterRefresh({ page: 2, pageSize: 10, total: 0, itemCount: 0 }),
    { page: 2, needsRefetch: false, isEmpty: true },
  );
});

test("normal pagination does not trigger an extra refetch", () => {
  assert.deepEqual(
    normalizePageAfterRefresh({ page: 2, pageSize: 10, total: 20, itemCount: 10 }),
    { page: 2, needsRefetch: false, isEmpty: false },
  );
  assert.deepEqual(
    normalizePageAfterRefresh({ page: 2, pageSize: 10, total: 19, itemCount: 9 }),
    { page: 2, needsRefetch: false, isEmpty: false },
  );
  assert.deepEqual(
    normalizePageAfterRefresh({ page: 1, pageSize: 10, total: 5, itemCount: 5 }),
    { page: 1, needsRefetch: false, isEmpty: false },
  );
});

test("an empty non-final page is preserved without creating a refetch loop", () => {
  assert.deepEqual(
    normalizePageAfterRefresh({ page: 2, pageSize: 10, total: 15, itemCount: 0 }),
    { page: 2, needsRefetch: false, isEmpty: true },
  );
});
