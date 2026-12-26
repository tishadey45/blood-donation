import assert from "node:assert/strict";
import test from "node:test";
import {
  AVATAR_ALLOWED_MIME_TYPES,
  AVATAR_MAX_SIZE_BYTES,
  validateAvatarFile,
} from "../src/lib/avatar-validation.ts";

test("avatar limits allow JPEG, PNG, and WebP up to 2 MB", () => {
  assert.deepEqual(AVATAR_ALLOWED_MIME_TYPES, [
    "image/jpeg",
    "image/png",
    "image/webp",
  ]);
  assert.equal(AVATAR_MAX_SIZE_BYTES, 2 * 1024 * 1024);
});

test("validateAvatarFile accepts supported image types within size limit", () => {
  assert.equal(validateAvatarFile({ type: "image/jpeg", size: 1024 }), null);
  assert.equal(validateAvatarFile({ type: "image/png", size: AVATAR_MAX_SIZE_BYTES }), null);
  assert.equal(validateAvatarFile({ type: "image/webp", size: 2048 }), null);
});

test("validateAvatarFile rejects unsupported file types", () => {
  assert.equal(
    validateAvatarFile({ type: "image/gif", size: 1024 }),
    "Please choose a JPG, PNG, or WebP image.",
  );
  assert.equal(
    validateAvatarFile({ type: "application/pdf", size: 1024 }),
    "Please choose a JPG, PNG, or WebP image.",
  );
});

test("validateAvatarFile rejects empty and oversized files", () => {
  assert.equal(
    validateAvatarFile({ type: "image/png", size: 0 }),
    "The selected image is empty. Please choose another image.",
  );
  assert.equal(
    validateAvatarFile({ type: "image/png", size: AVATAR_MAX_SIZE_BYTES + 1 }),
    "Image must be 2 MB or smaller.",
  );
});
