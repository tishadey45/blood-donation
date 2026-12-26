import assert from "node:assert/strict";
import test from "node:test";
import {
  getDashboardNavItems,
  isDashboardNavActive,
} from "../src/lib/dashboard-navigation.ts";

test("all three roles receive the implemented dashboard navigation", () => {
  for (const role of ["ADMIN", "DONOR", "VOLUNTEER"]) {
    const items = getDashboardNavItems(role);
    assert.ok(items.some((item) => item.href === "/dashboard"));
    assert.ok(items.some((item) => item.href === "/dashboard/profile"));
    assert.ok(items.every((item) => item.roles.includes(role)));
  }
});

test("navigation never exposes an item to an unauthorized role", () => {
  for (const role of ["ADMIN", "DONOR", "VOLUNTEER"]) {
    const items = getDashboardNavItems(role);
    assert.ok(items.every((item) => item.roles.includes(role)));
  }
});

test("My Donation Requests navigation is available only to donors", () => {
  const donorItems = getDashboardNavItems("DONOR");
  assert.ok(donorItems.some((item) => item.href === "/dashboard/my-donation-requests"));

  for (const role of ["ADMIN", "VOLUNTEER"]) {
    const items = getDashboardNavItems(role);
    assert.equal(
      items.some((item) => item.href === "/dashboard/my-donation-requests"),
      false,
    );
  }
});

test("dashboard navigation active state matches exact and nested paths", () => {
  assert.equal(isDashboardNavActive("/dashboard", "/dashboard"), true);
  assert.equal(isDashboardNavActive("/dashboard/profile", "/dashboard"), false);
  assert.equal(isDashboardNavActive("/dashboard/profile", "/dashboard/profile"), true);
  assert.equal(
    isDashboardNavActive("/dashboard/profile/edit", "/dashboard/profile"),
    true,
  );
});
