import { ApiError } from "./api";
import { validateAvatarFile } from "./avatar-validation";

interface UploadErrorResponse {
  error?: {
    code?: unknown;
    message?: unknown;
  };
}

function parseUploadError(payload: unknown, status: number): ApiError {
  if (payload && typeof payload === "object" && "error" in payload) {
    const { error } = payload as UploadErrorResponse;
    const code = typeof error?.code === "string" ? error.code : "UPLOAD_FAILED";
    const message =
      typeof error?.message === "string"
        ? error.message
        : "Unable to upload avatar. Please try again.";
    return new ApiError(status, code, message);
  }

  return new ApiError(
    status,
    "UPLOAD_FAILED",
    "Unable to upload avatar. Please try again.",
  );
}

export async function uploadAvatarImage(file: File): Promise<string> {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    throw new ApiError(400, "VALIDATION_ERROR", validationError);
  }

  const formData = new FormData();
  formData.append("file", file);

  let response: Response;
  try {
    response = await fetch("/api/upload/avatar", {
      method: "POST",
      body: formData,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Unable to reach the upload service. Please try again.",
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw parseUploadError(payload, response.status);
  }

  const url =
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    payload.data &&
    typeof payload.data === "object" &&
    "url" in payload.data &&
    typeof payload.data.url === "string"
      ? payload.data.url
      : null;

  if (!url) {
    throw new ApiError(
      502,
      "UPLOAD_FAILED",
      "The upload service returned an invalid response. Please try again.",
    );
  }

  return url;
}
