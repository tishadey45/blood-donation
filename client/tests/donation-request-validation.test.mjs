import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDonationRequestCreatePayload,
  buildDonationRequestUpdatePayload,
  validateDonationRequest,
} from "../src/lib/donation-request-validation.ts";

const validRequest = {
  recipientName: "Recipient Name",
  recipientDistrict: "Dhaka",
  recipientUpazila: "Savar",
  hospitalName: "Dhaka Medical College Hospital",
  fullAddress: "Zahir Raihan Rd, Dhaka",
  bloodGroup: "O+",
  donationDate: "2026-12-31",
  donationTime: "10:00",
  requestMessage: "Need blood urgently",
};

test("validateDonationRequest accepts valid editable fields", () => {
  assert.deepEqual(validateDonationRequest(validRequest), {});
});

test("validateDonationRequest requires all editable fields", () => {
  const errors = validateDonationRequest({
    recipientName: "",
    recipientDistrict: "",
    recipientUpazila: "",
    hospitalName: "",
    fullAddress: "",
    bloodGroup: "",
    donationDate: "",
    donationTime: "",
    requestMessage: "",
  });

  assert.deepEqual(Object.keys(errors).sort(), [
    "bloodGroup",
    "donationDate",
    "donationTime",
    "fullAddress",
    "hospitalName",
    "recipientDistrict",
    "recipientName",
    "recipientUpazila",
    "requestMessage",
  ]);
});

test("validateDonationRequest validates date, time, and lengths", () => {
  assert.equal(
    validateDonationRequest({ ...validRequest, donationDate: "2026-02-31" }).donationDate,
    "Please enter a valid donation date.",
  );
  assert.equal(
    validateDonationRequest({ ...validRequest, donationTime: "24:00" }).donationTime,
    "Please enter a valid donation time.",
  );
  assert.equal(
    validateDonationRequest({ ...validRequest, recipientName: "a".repeat(101) }).recipientName,
    "Recipient name must be at most 100 characters.",
  );
  assert.equal(
    validateDonationRequest({ ...validRequest, requestMessage: "a".repeat(1001) }).requestMessage,
    "Request message must be at most 1000 characters.",
  );
});

test("buildDonationRequestUpdatePayload includes only permitted editable fields", () => {
  const payload = buildDonationRequestUpdatePayload({
    ...validRequest,
    recipientName: "  Recipient Name  ",
    fullAddress: "  Zahir Raihan Rd, Dhaka  ",
  });

  assert.deepEqual(payload, {
    recipientName: "Recipient Name",
    recipientDistrict: "Dhaka",
    recipientUpazila: "Savar",
    hospitalName: "Dhaka Medical College Hospital",
    fullAddress: "Zahir Raihan Rd, Dhaka",
    bloodGroup: "O+",
    donationDate: "2026-12-31",
    donationTime: "10:00",
    requestMessage: "Need blood urgently",
  });
  assert.deepEqual(Object.keys(payload).sort(), [
    "bloodGroup",
    "donationDate",
    "donationTime",
    "fullAddress",
    "hospitalName",
    "recipientDistrict",
    "recipientName",
    "recipientUpazila",
    "requestMessage",
  ]);
  for (const forbidden of ["requesterId", "status", "donatedByUserId", "donatedByName", "donatedByEmail"]) {
    assert.equal(forbidden in payload, false);
  }
});

test("buildDonationRequestCreatePayload emits exactly the nine allowed fields", () => {
  const payload = buildDonationRequestCreatePayload({
    ...validRequest,
    recipientName: "  Recipient Name  ",
    requestMessage: "  Need blood urgently  ",
  });

  assert.deepEqual(Object.keys(payload).sort(), [
    "bloodGroup",
    "donationDate",
    "donationTime",
    "fullAddress",
    "hospitalName",
    "recipientDistrict",
    "recipientName",
    "recipientUpazila",
    "requestMessage",
  ]);
  assert.equal(payload.recipientName, "Recipient Name");
  assert.equal(payload.requestMessage, "Need blood urgently");
  for (const forbidden of [
    "requesterId",
    "requesterName",
    "requesterEmail",
    "status",
    "donatedByUserId",
    "donatedByName",
    "donatedByEmail",
    "role",
  ]) {
    assert.equal(forbidden in payload, false);
  }
});
