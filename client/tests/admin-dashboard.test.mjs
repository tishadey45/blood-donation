import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAdminDashboardCards,
  getAdminWelcomeName,
} from "../src/lib/admin-dashboard.ts";
import { formatCurrencyBDT } from "../src/lib/format.ts";

test("admin dashboard cards contain exactly the three required statistics", () => {
  const cards = buildAdminDashboardCards(
    {
      totalDonors: 12,
      totalFunding: 12500.5,
      totalBloodDonationRequests: 7,
    },
    formatCurrencyBDT,
  );

  assert.equal(cards.length, 3);
  assert.deepEqual(
    cards.map((card) => card.key),
    ["donors", "funding", "requests"],
  );
  assert.deepEqual(
    cards.map((card) => card.title),
    ["Total Donors", "Total Funding", "Total Donation Requests"],
  );
  assert.deepEqual(
    cards.map((card) => card.value),
    ["12", formatCurrencyBDT(12500.5), "7"],
  );
  assert.ok(cards[1].value.includes("12,500.50"));
});

test("admin dashboard cards display zero values correctly", () => {
  const cards = buildAdminDashboardCards(
    {
      totalDonors: 0,
      totalFunding: 0,
      totalBloodDonationRequests: 0,
    },
    formatCurrencyBDT,
  );

  assert.deepEqual(
    cards.map((card) => card.value),
    ["0", formatCurrencyBDT(0), "0"],
  );
  assert.equal(cards[1].value, "৳0.00");
});

test("admin welcome name uses session name and safe fallback", () => {
  assert.equal(getAdminWelcomeName("  Admin User  "), "Admin User");
  assert.equal(getAdminWelcomeName(""), "Admin");
  assert.equal(getAdminWelcomeName(null), "Admin");
  assert.equal(getAdminWelcomeName(undefined), "Admin");
});
