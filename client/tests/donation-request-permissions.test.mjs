import assert from "node:assert/strict";
import test from "node:test";
import {
  canCreateDonationRequest,
  canEditOrDeleteDonationRequest,
  canUpdateDonationRequestStatus,
} from "../src/lib/donation-request-permissions.ts";

test("status actions are allowed only for the assigned donor on in-progress requests", () => {
  assert.equal(
    canUpdateDonationRequestStatus(
      { status: "inprogress", donatedByUserId: "donor-1" },
      "donor-1",
    ),
    true,
  );
  assert.equal(
    canUpdateDonationRequestStatus(
      { status: "inprogress", donatedByUserId: "donor-2" },
      "donor-1",
    ),
    false,
  );
  assert.equal(
    canUpdateDonationRequestStatus(
      { status: "pending", donatedByUserId: null },
      "donor-1",
    ),
    false,
  );
  assert.equal(
    canUpdateDonationRequestStatus(
      { status: "done", donatedByUserId: "donor-1" },
      "donor-1",
    ),
    false,
  );
  assert.equal(
    canUpdateDonationRequestStatus(
      { status: "canceled", donatedByUserId: "donor-1" },
      "donor-1",
    ),
    false,
  );
});

test("only ACTIVE donors can create donation requests", () => {
  assert.equal(canCreateDonationRequest({ role: "DONOR", status: "ACTIVE" }), true);
  assert.equal(canCreateDonationRequest({ role: "DONOR", status: "BLOCKED" }), false);
  assert.equal(canCreateDonationRequest({ role: "ADMIN", status: "ACTIVE" }), false);
  assert.equal(canCreateDonationRequest({ role: "VOLUNTEER", status: "ACTIVE" }), false);
});

test("edit/delete permissions respect donor ownership and roles", () => {
  const request = { requesterId: "donor-1" };

  assert.equal(
    canEditOrDeleteDonationRequest(request, { id: "donor-1", role: "DONOR" }),
    true,
  );
  assert.equal(
    canEditOrDeleteDonationRequest(request, { id: "donor-2", role: "DONOR" }),
    false,
  );
  assert.equal(
    canEditOrDeleteDonationRequest(request, { id: "admin-1", role: "ADMIN" }),
    true,
  );
  assert.equal(
    canEditOrDeleteDonationRequest(request, { id: "volunteer-1", role: "VOLUNTEER" }),
    false,
  );
});
