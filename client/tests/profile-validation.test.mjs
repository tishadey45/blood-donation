import assert from "node:assert/strict";
import test from "node:test";
import {
  buildProfileUpdatePayload,
  validateProfile,
} from "../src/lib/profile-validation.ts";

const validProfile = {
  name: "Test User",
  avatar: "https://i.ibb.co/example/avatar.png",
  bloodGroup: "O+",
  district: "Dhaka",
  upazila: "Savar",
};

test("validateProfile accepts a complete valid profile", () => {
  assert.deepEqual(validateProfile(validProfile), {});
});

test("validateProfile requires all editable fields and a valid avatar URL", () => {
  const errors = validateProfile({
    name: "",
    avatar: "",
    bloodGroup: "",
    district: "",
    upazila: "",
  });

  assert.deepEqual(Object.keys(errors).sort(), [
    "avatar",
    "bloodGroup",
    "district",
    "name",
    "upazila",
  ]);
  assert.equal(
    validateProfile({ ...validProfile, avatar: "not-a-url" }).avatar,
    "Avatar must be a valid uploaded image URL.",
  );
});

test("validateProfile enforces name length limits", () => {
  assert.equal(
    validateProfile({ ...validProfile, name: "a".repeat(101) }).name,
    "Name must be at most 100 characters.",
  );
});

test("buildProfileUpdatePayload includes only permitted profile fields", () => {
  const payload = buildProfileUpdatePayload({
    ...validProfile,
    name: "  Updated Name  ",
    district: " Dhaka ",
    upazila: " Savar ",
  });

  assert.deepEqual(payload, {
    name: "Updated Name",
    avatar: validProfile.avatar,
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Savar",
  });
  assert.deepEqual(Object.keys(payload).sort(), [
    "avatar",
    "bloodGroup",
    "district",
    "name",
    "upazila",
  ]);
  assert.equal("email" in payload, false);
  assert.equal("role" in payload, false);
  assert.equal("status" in payload, false);
});
