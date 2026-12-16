/**
 * Vocabulary of the BFF-held session: the cookie, the crypto format and the wire codes of the
 * failures the web host itself reports (the backend's own codes live in `entities/auth`).
 */

/**
 * `__Host-` pins the cookie to this exact host over https: no Domain, Path=/, Secure. Browsers
 * refuse that prefix without Secure, and treat plain-http localhost as insecure for it, so
 * development over http uses the unprefixed name. Chosen only in `session.cookie.ts`.
 */
export const SESSION_COOKIE_NAMES = {
  SECURE: "__Host-trellis-session",
  INSECURE_DEV: "trellis-session",
} as const;

export const SESSION_COOKIE_PATH = "/";

/**
 * The backend's refresh token lives 30 days from sign-in and rotation does not extend it, so a
 * longer cookie only holds a session the backend has already ended.
 */
export const SESSION_COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export const SESSION_CRYPTO = {
  ALGORITHM: "AES-GCM",
  KEY_BYTES: 32,
  IV_BYTES: 12,
  /** Bumped when the sealed layout changes; an older cookie then fails to open and is dropped. */
  VERSION: "v1",
  VERSION_SEPARATOR: ".",
} as const;

/** Failures the web host reports itself; same SCREAMING_SNAKE style as the backend's codes. */
export const SESSION_ERRORS = {
  NOT_CONFIGURED: "WEB_SESSION_NOT_CONFIGURED",
  CROSS_SITE_REFUSED: "WEB_CROSS_SITE_REQUEST_REFUSED",
  JSON_REQUIRED: "WEB_JSON_REQUIRED",
  NO_SESSION: "WEB_NO_SESSION",
} as const;

/** `Sec-Fetch-Site` values (Fetch Metadata) the origin check reads. */
export const FETCH_SITE = {
  SAME_ORIGIN: "same-origin",
} as const;

export const SAFE_METHODS: readonly string[] = ["GET", "HEAD", "OPTIONS"];

/**
 * First path segment (after the locale) of every route under `app/[locale]/(protected)`. The
 * proxy redirects these without a session; `RequireAuth` stays as the UX fallback if a new
 * protected folder is added and this list is forgotten.
 */
export const PROTECTED_SEGMENTS: readonly string[] = [
  "account",
  "admin",
  "admin-preview",
  "assessments",
  "home",
  "learn",
  "learner-preview",
  "preview",
  "search",
  "studio",
  "video",
];
