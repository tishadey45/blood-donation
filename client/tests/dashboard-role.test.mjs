import assert from "node:assert/strict";
import test from "node:test";
import { resolveDashboardView } from "../src/lib/dashboard-role.ts";

test("active users resolve to their role-specific dashboard views", () => {
  assert.equal(resolveDashboardView("ADMIN", "ACTIVE"), "admin");
  assert.equal(resolveDashboardView("DONOR", "ACTIVE"), "donor");
  assert.equal(resolveDashboardView("VOLUNTEER", "ACTIVE"), "volunteer");
});

test("blocked or unknown users are unauthorized", () => {
  assert.equal(resolveDashboardView("ADMIN", "BLOCKED"), "unauthorized");
  assert.equal(resolveDashboardView("DONOR", "BLOCKED"), "unauthorized");
  assert.equal(resolveDashboardView("VOLUNTEER", "BLOCKED"), "unauthorized");
  assert.equal(resolveDashboardView("UNKNOWN", "ACTIVE"), "unauthorized");
  assert.equal(resolveDashboardView(null, "ACTIVE"), "unauthorized");
  assert.equal(resolveDashboardView("ADMIN", null), "unauthorized");
});
