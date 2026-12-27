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

test("Funding navigation is available to all three active roles", () => {
  for (const role of ["ADMIN", "DONOR", "VOLUNTEER"]) {
    const items = getDashboardNavItems(role);
    assert.ok(items.some((item) => item.href === "/dashboard/funding"));
  }
});

test("donor-only navigation is hidden from admin and volunteer roles", () => {
  const donorItems = getDashboardNavItems("DONOR");
  assert.ok(donorItems.some((item) => item.href === "/dashboard/my-donation-requests"));
  assert.ok(donorItems.some((item) => item.href === "/dashboard/create-donation-request"));

  for (const role of ["ADMIN", "VOLUNTEER"]) {
    const items = getDashboardNavItems(role);
    assert.equal(
      items.some((item) => item.href === "/dashboard/my-donation-requests"),
      false,
    );
    assert.equal(
      items.some((item) => item.href === "/dashboard/create-donation-request"),
      false,
    );
  }
});

test("All Users navigation is available only to admins", () => {
  const adminItems = getDashboardNavItems("ADMIN");
  assert.ok(adminItems.some((item) => item.href === "/dashboard/all-users"));

  for (const role of ["DONOR", "VOLUNTEER"]) {
    const items = getDashboardNavItems(role);
    assert.equal(
      items.some((item) => item.href === "/dashboard/all-users"),
      false,
    );
  }
});

test("All Blood Donation Requests navigation is shared by admins and volunteers only", () => {
  for (const role of ["ADMIN", "VOLUNTEER"]) {
    const items = getDashboardNavItems(role);
    assert.ok(
      items.some((item) => item.href === "/dashboard/all-blood-donation-request"),
    );
  }

  const donorItems = getDashboardNavItems("DONOR");
  assert.equal(
    donorItems.some((item) => item.href === "/dashboard/all-blood-donation-request"),
    false,
  );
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
