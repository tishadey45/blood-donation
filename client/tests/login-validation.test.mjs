import assert from "node:assert/strict";
import test from "node:test";
import { validateLogin } from "../src/lib/login-validation.ts";

test("validateLogin accepts valid email and password", () => {
  assert.deepEqual(
    validateLogin({ email: "donor@example.com", password: "password123" }),
    {},
  );
});

test("validateLogin requires email and password", () => {
  assert.deepEqual(validateLogin({ email: "", password: "" }), {
    email: "Email is required.",
    password: "Password is required.",
  });
});

test("validateLogin rejects invalid email formats", () => {
  assert.equal(
    validateLogin({ email: "not-an-email", password: "password123" }).email,
    "Please enter a valid email address.",
  );
  assert.equal(
    validateLogin({ email: "user@", password: "password123" }).email,
    "Please enter a valid email address.",
  );
});
