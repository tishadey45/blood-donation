export const AVATAR_MAX_SIZE_BYTES = 2 * 1024 * 1024;

export const AVATAR_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AvatarMimeType = (typeof AVATAR_ALLOWED_MIME_TYPES)[number];

export function validateAvatarFile(file: Pick<File, "type" | "size">): string | null {
  if (!AVATAR_ALLOWED_MIME_TYPES.includes(file.type as AvatarMimeType)) {
    return "Please choose a JPG, PNG, or WebP image.";
  }

  if (file.size === 0) {
    return "The selected image is empty. Please choose another image.";
  }

  if (file.size > AVATAR_MAX_SIZE_BYTES) {
    return "Image must be 2 MB or smaller.";
  }

  return null;
}
