import assert from "node:assert/strict";
import test from "node:test";
import {
  DONOR_SEARCH_PAGE_SIZE,
  getDonorInitials,
  getDonorSearchError,
  getDonorSearchPaginationState,
  getSafeDonorAvatarUrl,
  validateDonorSearchCriteria,
} from "../src/lib/donor-search.ts";

test("validateDonorSearchCriteria requires at least one filter", () => {
  const result = validateDonorSearchCriteria({
    bloodGroup: "",
    district: "",
    upazila: "",
  });

  assert.equal(result.valid, false);
  assert.equal(result.criteria, null);
  assert.match(result.error ?? "", /at least one filter/i);
});

test("validateDonorSearchCriteria allows blood-group-only and district-only searches", () => {
  assert.deepEqual(
    validateDonorSearchCriteria({
      bloodGroup: "O+",
      district: "",
      upazila: "",
    }),
    { valid: true, error: null, criteria: { bloodGroup: "O+" } },
  );

  assert.deepEqual(
    validateDonorSearchCriteria({
      bloodGroup: "",
      district: " Dhaka ",
      upazila: "",
    }),
    { valid: true, error: null, criteria: { district: "Dhaka" } },
  );
});

test("validateDonorSearchCriteria requires a district when upazila is selected", () => {
  const result = validateDonorSearchCriteria({
    bloodGroup: "A+",
    district: "",
    upazila: "Savar",
  });

  assert.equal(result.valid, false);
  assert.equal(result.criteria, null);
  assert.match(result.error ?? "", /district/i);
});

test("validateDonorSearchCriteria accepts combined filters and trims locations", () => {
  const result = validateDonorSearchCriteria({
    bloodGroup: "AB-",
    district: " Dhaka ",
    upazila: " Savar ",
  });

  assert.equal(result.valid, true);
  assert.equal(result.error, null);
  assert.deepEqual(result.criteria, {
    bloodGroup: "AB-",
    district: "Dhaka",
    upazila: "Savar",
  });
});

test("donor pagination state enforces page bounds and loading state", () => {
  assert.equal(DONOR_SEARCH_PAGE_SIZE, 9);

  assert.deepEqual(getDonorSearchPaginationState(1, 0, 9, false), {
    totalPages: 1,
    canGoPrevious: false,
    canGoNext: false,
  });
  assert.deepEqual(getDonorSearchPaginationState(1, 10, 9, false), {
    totalPages: 2,
    canGoPrevious: false,
    canGoNext: true,
  });
  assert.deepEqual(getDonorSearchPaginationState(2, 10, 9, false), {
    totalPages: 2,
    canGoPrevious: true,
    canGoNext: false,
  });
  assert.deepEqual(getDonorSearchPaginationState(2, 27, 9, true), {
    totalPages: 3,
    canGoPrevious: false,
    canGoNext: false,
  });
});

test("donor search error mapping returns safe messages", () => {
  assert.equal(
    getDonorSearchError({ status: 0, code: "NETWORK_ERROR" }),
    "Unable to reach the server. Please check your connection and try again.",
  );
  assert.equal(
    getDonorSearchError({ status: 400, code: "VALIDATION_ERROR" }),
    "Please check your search filters and try again.",
  );
  assert.equal(
    getDonorSearchError({ status: 500, code: "INTERNAL_ERROR" }),
    "Unable to search donors right now. Please try again later.",
  );
  assert.equal(
    getDonorSearchError(new Error("unexpected")),
    "Unable to search donors. Please try again.",
  );
});

test("getSafeDonorAvatarUrl accepts only safe HTTP/HTTPS avatar URLs", () => {
  assert.equal(
    getSafeDonorAvatarUrl("https://example.com/avatar.png"),
    "https://example.com/avatar.png",
  );
  assert.equal(
    getSafeDonorAvatarUrl("http://example.com/avatar.png"),
    "http://example.com/avatar.png",
  );
  assert.equal(getSafeDonorAvatarUrl("javascript:alert(1)"), null);
  assert.equal(getSafeDonorAvatarUrl("data:image/png;base64,abc"), null);
  assert.equal(getSafeDonorAvatarUrl("https://user:pass@example.com/avatar.png"), null);
  assert.equal(getSafeDonorAvatarUrl("not a url"), null);
  assert.equal(getSafeDonorAvatarUrl(null), null);
  assert.equal(getSafeDonorAvatarUrl(""), null);
});

test("getDonorInitials provides safe fallback initials", () => {
  assert.equal(getDonorInitials("Ayesha Rahman"), "AR");
  assert.equal(getDonorInitials("Alice"), "AL");
  assert.equal(getDonorInitials("  "), "?");
});
