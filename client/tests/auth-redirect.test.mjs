import assert from "node:assert/strict";
import test from "node:test";
import {
  buildLoginHref,
  getSafeRedirectPath,
} from "../src/lib/auth-redirect.ts";

test("getSafeRedirectPath preserves safe same-origin relative paths", () => {
  assert.equal(
    getSafeRedirectPath("/donation-requests/507f1f77bcf86cd799439011"),
    "/donation-requests/507f1f77bcf86cd799439011",
  );
  assert.equal(
    getSafeRedirectPath("/donation-requests/abc?created=1#details"),
    "/donation-requests/abc?created=1#details",
  );
  assert.equal(getSafeRedirectPath("  /dashboard  "), "/dashboard");
});

test("getSafeRedirectPath falls back for missing or invalid values", () => {
  assert.equal(getSafeRedirectPath(null), "/dashboard");
  assert.equal(getSafeRedirectPath(undefined), "/dashboard");
  assert.equal(getSafeRedirectPath(""), "/dashboard");
  assert.equal(getSafeRedirectPath("dashboard"), "/dashboard");
  assert.equal(getSafeRedirectPath("https://evil.example"), "/dashboard");
  assert.equal(getSafeRedirectPath("http://evil.example"), "/dashboard");
  assert.equal(getSafeRedirectPath("//evil.example"), "/dashboard");
  assert.equal(getSafeRedirectPath("///evil.example"), "/dashboard");
  assert.equal(getSafeRedirectPath("/\\evil.example"), "/dashboard");
  assert.equal(getSafeRedirectPath("\\\\evil.example"), "/dashboard");
  assert.equal(getSafeRedirectPath("javascript:alert(1)"), "/dashboard");
  assert.equal(getSafeRedirectPath("/dashboard\nSet-Cookie: x=1"), "/dashboard");
  assert.equal(getSafeRedirectPath("/dashboard\u0000"), "/dashboard");
});

test("getSafeRedirectPath supports a custom fallback", () => {
  assert.equal(getSafeRedirectPath("https://evil.example", ""), "");
  assert.equal(getSafeRedirectPath("/safe/path", ""), "/safe/path");
});

test("buildLoginHref encodes safe return paths and rejects unsafe paths", () => {
  assert.equal(
    buildLoginHref("/donation-requests/507f1f77bcf86cd799439011"),
    "/login?redirect=%2Fdonation-requests%2F507f1f77bcf86cd799439011",
  );
  assert.equal(buildLoginHref("/dashboard?tab=recent"), "/login?redirect=%2Fdashboard%3Ftab%3Drecent");
  assert.equal(buildLoginHref("https://evil.example"), "/login");
  assert.equal(buildLoginHref("//evil.example"), "/login");
  assert.equal(buildLoginHref(null), "/login");
});
