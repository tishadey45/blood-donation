import assert from "node:assert/strict";
import test from "node:test";
import {
  canAccessSharedDonationRequests,
  canConfirmDonationRequest,
  canCreateDonationRequest,
  canEditOrDeleteDonationRequest,
  canUpdateDonationRequestStatus,
  canUpdateDonationRequestStatusForUser,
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

test("shared all-requests access is limited to active admins and volunteers", () => {
  assert.equal(canAccessSharedDonationRequests({ role: "ADMIN", status: "ACTIVE" }), true);
  assert.equal(canAccessSharedDonationRequests({ role: "VOLUNTEER", status: "ACTIVE" }), true);
  assert.equal(canAccessSharedDonationRequests({ role: "DONOR", status: "ACTIVE" }), false);
  assert.equal(canAccessSharedDonationRequests({ role: "ADMIN", status: "BLOCKED" }), false);
  assert.equal(canAccessSharedDonationRequests({ role: "VOLUNTEER", status: "BLOCKED" }), false);
  assert.equal(canAccessSharedDonationRequests({ role: "UNKNOWN", status: "ACTIVE" }), false);
});

test("role-aware status permissions match backend rules", () => {
  const admin = { id: "admin-1", role: "ADMIN" };
  const donor = { id: "donor-1", role: "DONOR" };
  const volunteer = { id: "volunteer-1", role: "VOLUNTEER" };
  const inprogressAssignedToOther = {
    status: "inprogress",
    donatedByUserId: "donor-2",
  };

  assert.equal(canUpdateDonationRequestStatusForUser(inprogressAssignedToOther, admin), true);
  assert.equal(canUpdateDonationRequestStatusForUser(inprogressAssignedToOther, volunteer), true);
  assert.equal(canUpdateDonationRequestStatusForUser(inprogressAssignedToOther, donor), false);

  const assignedToDonor = { status: "inprogress", donatedByUserId: "donor-1" };
  assert.equal(canUpdateDonationRequestStatusForUser(assignedToDonor, donor), true);

  for (const status of ["pending", "done", "canceled"]) {
    const request = { status, donatedByUserId: "donor-1" };
    assert.equal(canUpdateDonationRequestStatusForUser(request, admin), false);
    assert.equal(canUpdateDonationRequestStatusForUser(request, donor), false);
    assert.equal(canUpdateDonationRequestStatusForUser(request, volunteer), false);
  }
});

test("only ACTIVE donors can create donation requests", () => {
  assert.equal(canCreateDonationRequest({ role: "DONOR", status: "ACTIVE" }), true);
  assert.equal(canCreateDonationRequest({ role: "DONOR", status: "BLOCKED" }), false);
  assert.equal(canCreateDonationRequest({ role: "ADMIN", status: "ACTIVE" }), false);
  assert.equal(canCreateDonationRequest({ role: "VOLUNTEER", status: "ACTIVE" }), false);
});

test("only ACTIVE donors can confirm pending requests", () => {
  const pendingRequest = { status: "pending" };

  assert.equal(
    canConfirmDonationRequest(pendingRequest, { role: "DONOR", status: "ACTIVE" }),
    true,
  );
  assert.equal(
    canConfirmDonationRequest(pendingRequest, { role: "ADMIN", status: "ACTIVE" }),
    false,
  );
  assert.equal(
    canConfirmDonationRequest(pendingRequest, { role: "VOLUNTEER", status: "ACTIVE" }),
    false,
  );
  assert.equal(
    canConfirmDonationRequest(pendingRequest, { role: "DONOR", status: "BLOCKED" }),
    false,
  );
  assert.equal(
    canConfirmDonationRequest(pendingRequest, { role: "UNKNOWN", status: "ACTIVE" }),
    false,
  );

  for (const status of ["inprogress", "done", "canceled"]) {
    assert.equal(
      canConfirmDonationRequest({ status }, { role: "DONOR", status: "ACTIVE" }),
      false,
    );
  }
});

test("requester identity does not restrict confirmation of a pending request", () => {
  const request = {
    status: "pending",
    requesterId: "donor-1",
    donatedByUserId: null,
  };

  assert.equal(
    canConfirmDonationRequest(request, {
      id: "donor-1",
      role: "DONOR",
      status: "ACTIVE",
    }),
    true,
  );
  assert.equal(
    canConfirmDonationRequest(request, {
      id: "donor-2",
      role: "DONOR",
      status: "ACTIVE",
    }),
    true,
  );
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
