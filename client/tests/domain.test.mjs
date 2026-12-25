import assert from "node:assert/strict";
import test from "node:test";
import {
  ACCOUNT_STATUSES,
  BLOOD_GROUPS,
  DONATION_REQUEST_STATUSES,
  ROLES,
} from "../src/lib/domain.ts";
import {
  formatCurrencyBDT,
  formatDate,
  formatTime,
} from "../src/lib/format.ts";

test("domain constants match backend contract values", () => {
  assert.deepEqual(BLOOD_GROUPS, [
    "A+",
    "A-",
    "B+",
    "B-",
    "AB+",
    "AB-",
    "O+",
    "O-",
  ]);
  assert.deepEqual(ROLES, ["ADMIN", "DONOR", "VOLUNTEER"]);
  assert.deepEqual(ACCOUNT_STATUSES, ["ACTIVE", "BLOCKED"]);
  assert.deepEqual(DONATION_REQUEST_STATUSES, [
    "pending",
    "inprogress",
    "done",
    "canceled",
  ]);
});

test("formatCurrencyBDT formats BDT amounts with two decimals", () => {
  assert.equal(formatCurrencyBDT(1234.5), "৳1,234.50");
  assert.equal(formatCurrencyBDT(0), "৳0.00");
  assert.equal(formatCurrencyBDT(-25.1), "-৳25.10");
});

test("formatCurrencyBDT returns a fallback for non-finite input", () => {
  assert.equal(formatCurrencyBDT(Number.NaN), "—");
  assert.equal(formatCurrencyBDT(Number.POSITIVE_INFINITY), "—");
  assert.equal(formatCurrencyBDT(Number.NEGATIVE_INFINITY), "—");
});

test("formatDate formats calendar dates without timezone shifts", () => {
  assert.equal(formatDate("2026-12-25"), "25 Dec 2026");
  assert.equal(formatDate("2024-02-29"), "29 Feb 2024");
  assert.equal(formatDate("2026-12-25T18:30:00.000Z"), "25 Dec 2026");
  assert.equal(formatDate(new Date("2026-12-25T00:00:00.000Z")), "25 Dec 2026");
});

test("formatDate returns a fallback for invalid or missing input", () => {
  assert.equal(formatDate("2026-02-31"), "—");
  assert.equal(formatDate("not-a-date"), "—");
  assert.equal(formatDate(""), "—");
  assert.equal(formatDate("   "), "—");
  assert.equal(formatDate(null), "—");
  assert.equal(formatDate(undefined), "—");
  assert.equal(formatDate(new Date("invalid")), "—");
});

test("formatTime formats 24-hour times as 12-hour times", () => {
  assert.equal(formatTime("00:00"), "12:00 AM");
  assert.equal(formatTime("09:05"), "9:05 AM");
  assert.equal(formatTime("12:00"), "12:00 PM");
  assert.equal(formatTime("13:45"), "1:45 PM");
  assert.equal(formatTime("23:59"), "11:59 PM");
});

test("formatTime returns a fallback for invalid or missing input", () => {
  assert.equal(formatTime("24:00"), "—");
  assert.equal(formatTime("12:60"), "—");
  assert.equal(formatTime("9:05"), "—");
  assert.equal(formatTime(""), "—");
  assert.equal(formatTime(null), "—");
  assert.equal(formatTime(undefined), "—");
});
