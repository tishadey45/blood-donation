import assert from "node:assert/strict";
import test from "node:test";
import { validateRegistration } from "../src/lib/registration-validation.ts";

const validValues = {
  name: "Test Donor",
  email: "donor@example.com",
  avatar: "https://i.ibb.co/example/avatar.png",
  bloodGroup: "O+",
  district: "Dhaka",
  upazila: "Savar",
  password: "password123",
  confirmPassword: "password123",
};

test("validateRegistration accepts valid registration values", () => {
  assert.deepEqual(validateRegistration(validValues), {});
});

test("validateRegistration requires all mandatory fields", () => {
  const errors = validateRegistration({
    name: "",
    email: "",
    avatar: "",
    bloodGroup: "",
    district: "",
    upazila: "",
    password: "",
    confirmPassword: "",
  });

  assert.deepEqual(Object.keys(errors).sort(), [
    "avatar",
    "bloodGroup",
    "confirmPassword",
    "district",
    "email",
    "name",
    "password",
    "upazila",
  ]);
});

test("validateRegistration validates email and avatar URL formats", () => {
  assert.equal(
    validateRegistration({ ...validValues, email: "not-an-email" }).email,
    "Please enter a valid email address.",
  );
  assert.equal(
    validateRegistration({ ...validValues, avatar: "not-a-url" }).avatar,
    "Avatar must be a valid uploaded image URL.",
  );
});

test("validateRegistration enforces password rules and confirmation", () => {
  assert.equal(
    validateRegistration({ ...validValues, password: "short", confirmPassword: "short" }).password,
    "Password must be at least 8 characters.",
  );
  assert.equal(
    validateRegistration({ ...validValues, password: "a".repeat(129), confirmPassword: "a".repeat(129) }).password,
    "Password must be at most 128 characters.",
  );
  assert.equal(
    validateRegistration({ ...validValues, confirmPassword: "different123" }).confirmPassword,
    "Passwords do not match.",
  );
});

test("validateRegistration enforces name and email length limits", () => {
  assert.equal(
    validateRegistration({ ...validValues, name: "a".repeat(101) }).name,
    "Name must be at most 100 characters.",
  );
  assert.equal(
    validateRegistration({ ...validValues, email: `${"a".repeat(250)}@example.com` }).email,
    "Email must be at most 254 characters.",
  );
});
