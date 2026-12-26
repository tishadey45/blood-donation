import { validateAvatarFile } from "../../../../lib/avatar-validation";

const IMAGEBB_UPLOAD_URL = "https://api.imgbb.com/1/upload";
const IMAGEBB_TIMEOUT_MS = 15_000;

interface ImageBbResponse {
  success?: unknown;
  data?: {
    url?: unknown;
  };
}

function jsonError(status: number, code: string, message: string): Response {
  return Response.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

async function hasSupportedImageSignature(file: File): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());

  if (
    file.type === "image/jpeg" &&
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return true;
  }

  if (
    file.type === "image/png" &&
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return true;
  }

  if (
    file.type === "image/webp" &&
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return true;
  }

  return false;
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.IMAGEBB_API_KEY?.trim();
  if (!apiKey) {
    return jsonError(
      503,
      "SERVICE_UNAVAILABLE",
      "Avatar upload service is not configured. Please try again later.",
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Invalid upload request. Please choose an image and try again.",
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return jsonError(400, "VALIDATION_ERROR", "Please choose an image to upload.");
  }

  const validationError = validateAvatarFile(file);
  if (validationError) {
    return jsonError(400, "VALIDATION_ERROR", validationError);
  }

  if (!(await hasSupportedImageSignature(file))) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "The selected file is not a valid JPG, PNG, or WebP image.",
    );
  }

  const upstreamForm = new FormData();
  upstreamForm.append("image", file, file.name || "avatar");

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(
      `${IMAGEBB_UPLOAD_URL}?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: upstreamForm,
        cache: "no-store",
        signal: AbortSignal.timeout(IMAGEBB_TIMEOUT_MS),
      },
    );
  } catch {
    return jsonError(
      502,
      "UPLOAD_FAILED",
      "Unable to upload avatar right now. Please try again.",
    );
  }

  if (!upstreamResponse.ok) {
    return jsonError(
      502,
      "UPLOAD_FAILED",
      "Unable to upload avatar right now. Please try again.",
    );
  }

  let payload: ImageBbResponse | null = null;
  try {
    payload = (await upstreamResponse.json()) as ImageBbResponse;
  } catch {
    payload = null;
  }

  const imageUrl =
    payload?.success === true && typeof payload.data?.url === "string"
      ? payload.data.url
      : null;

  if (!imageUrl) {
    return jsonError(
      502,
      "UPLOAD_FAILED",
      "The image upload service returned an invalid response. Please try again.",
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(imageUrl);
  } catch {
    return jsonError(
      502,
      "UPLOAD_FAILED",
      "The image upload service returned an invalid image URL. Please try again.",
    );
  }

  if (parsedUrl.protocol !== "https:" || parsedUrl.href.length > 2048) {
    return jsonError(
      502,
      "UPLOAD_FAILED",
      "The image upload service returned an invalid image URL. Please try again.",
    );
  }

  return Response.json(
    { data: { url: parsedUrl.href } },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
