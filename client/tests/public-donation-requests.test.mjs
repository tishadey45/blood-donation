import assert from "node:assert/strict";
import test from "node:test";
import { ApiError } from "../src/lib/api.ts";
import {
  PUBLIC_DONATION_REQUESTS_PAGE_SIZE,
  getPublicDonationRequestsError,
  getPublicPaginationState,
} from "../src/lib/public-donation-requests.ts";

test("public pagination state derives page bounds and disables invalid navigation", () => {
  assert.equal(PUBLIC_DONATION_REQUESTS_PAGE_SIZE, 9);

  assert.deepEqual(getPublicPaginationState(1, 0, 9, false), {
    totalPages: 1,
    canGoPrevious: false,
    canGoNext: false,
  });
  assert.deepEqual(getPublicPaginationState(1, 11, 9, false), {
    totalPages: 2,
    canGoPrevious: false,
    canGoNext: true,
  });
  assert.deepEqual(getPublicPaginationState(2, 11, 9, false), {
    totalPages: 2,
    canGoPrevious: true,
    canGoNext: false,
  });
});

test("public pagination state disables both buttons while loading", () => {
  assert.deepEqual(getPublicPaginationState(2, 27, 9, true), {
    totalPages: 3,
    canGoPrevious: false,
    canGoNext: false,
  });
});

test("public listing error mapping returns safe messages", () => {
  assert.equal(
    getPublicDonationRequestsError(new ApiError(0, "NETWORK_ERROR", "offline")),
    "Unable to reach the server. Please check your connection and try again.",
  );
  assert.equal(
    getPublicDonationRequestsError(new ApiError(500, "INTERNAL_ERROR", "boom")),
    "Unable to load pending donation requests right now. Please try again later.",
  );
  assert.equal(
    getPublicDonationRequestsError(new ApiError(401, "UNAUTHENTICATED", "no")),
    "Unable to load pending donation requests right now. Please try again later.",
  );
  assert.equal(
    getPublicDonationRequestsError(new Error("unexpected")),
    "Unable to load pending donation requests. Please try again.",
  );
});
