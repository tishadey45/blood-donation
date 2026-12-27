import assert from "node:assert/strict";
import test from "node:test";
import {
  canAccessAdminUsers,
  getActionLabel,
  getAvailableUserActions,
} from "../src/lib/admin-user-permissions.ts";

test("only active admin users can access admin user management", () => {
  assert.equal(canAccessAdminUsers({ role: "ADMIN", status: "ACTIVE" }), true);
  assert.equal(canAccessAdminUsers({ role: "ADMIN", status: "BLOCKED" }), false);
  assert.equal(canAccessAdminUsers({ role: "DONOR", status: "ACTIVE" }), false);
  assert.equal(canAccessAdminUsers({ role: "VOLUNTEER", status: "ACTIVE" }), false);
});

test("available actions match role and status rules", () => {
  const currentAdminId = "admin-1";

  assert.deepEqual(
    getAvailableUserActions(
      { id: "donor-1", role: "DONOR", status: "ACTIVE" },
      currentAdminId,
    ),
    ["block", "make-volunteer", "make-admin"],
  );
  assert.deepEqual(
    getAvailableUserActions(
      { id: "vol-1", role: "VOLUNTEER", status: "ACTIVE" },
      currentAdminId,
    ),
    ["block", "make-admin"],
  );
  assert.deepEqual(
    getAvailableUserActions(
      { id: "admin-2", role: "ADMIN", status: "ACTIVE" },
      currentAdminId,
    ),
    ["block"],
  );
  assert.deepEqual(
    getAvailableUserActions(
      { id: "donor-blocked", role: "DONOR", status: "BLOCKED" },
      currentAdminId,
    ),
    ["unblock"],
  );
  assert.deepEqual(
    getAvailableUserActions(
      { id: "vol-blocked", role: "VOLUNTEER", status: "BLOCKED" },
      currentAdminId,
    ),
    ["unblock"],
  );
  assert.deepEqual(
    getAvailableUserActions(
      { id: "admin-blocked", role: "ADMIN", status: "BLOCKED" },
      currentAdminId,
    ),
    ["unblock"],
  );
});

test("current admin row hides all actions and no demotion action exists", () => {
  assert.deepEqual(
    getAvailableUserActions(
      { id: "admin-1", role: "ADMIN", status: "ACTIVE" },
      "admin-1",
    ),
    [],
  );

  for (const role of ["DONOR", "VOLUNTEER", "ADMIN"]) {
    for (const status of ["ACTIVE", "BLOCKED"]) {
      const actions = getAvailableUserActions(
        { id: "user-1", role, status },
        "admin-1",
      );
      assert.equal(actions.includes("demote"), false);
      if (status === "BLOCKED") {
        assert.deepEqual(actions, ["unblock"]);
      }
    }
  }
});

test("action labels are user-friendly", () => {
  assert.equal(getActionLabel("block"), "Block");
  assert.equal(getActionLabel("unblock"), "Unblock");
  assert.equal(getActionLabel("make-volunteer"), "Make Volunteer");
  assert.equal(getActionLabel("make-admin"), "Make Admin");
});
