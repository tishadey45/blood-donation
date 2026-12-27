export const DEFAULT_POST_LOGIN_PATH = "/dashboard";

const SAFE_BASE_ORIGIN = "https://blood-donation.invalid";
const UNSAFE_PATH_CHARACTERS = /[\\\u0000-\u001F\u007F]/;

export function getSafeRedirectPath(
  value: string | null | undefined,
  fallback: string = DEFAULT_POST_LOGIN_PATH,
): string {
  if (typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();
  if (!trimmed || !trimmed.startsWith("/")) {
    return fallback;
  }

  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  if (UNSAFE_PATH_CHARACTERS.test(trimmed)) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, SAFE_BASE_ORIGIN);
    if (parsed.origin !== SAFE_BASE_ORIGIN) {
      return fallback;
    }

    if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function buildLoginHref(redirectPath?: string | null): string {
  const safePath = getSafeRedirectPath(redirectPath, "");
  if (!safePath) {
    return "/login";
  }

  return `/login?redirect=${encodeURIComponent(safePath)}`;
}
