import { protectedSegments } from "@/shared/navigation/appAreas.utils";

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

/**
 * The browser's device token, which ties a timed exam to this browser. It outlives sessions on
 * purpose: signing out and in again must not look like another computer. 400 days is the longest
 * browsers keep a cookie.
 */
export const DEVICE_COOKIE = {
  SECURE_NAME: "__Host-trellis-device",
  INSECURE_DEV_NAME: "trellis-device",
  MAX_AGE_SECONDS: 400 * 24 * 60 * 60,
  /** 256 bits; the backend asks for 128 or more, base64url, 22 to 128 characters. */
  TOKEN_BYTES: 32,
  TOKEN_PATTERN: /^[A-Za-z0-9_-]{22,128}$/,
} as const;

export const SESSION_CRYPTO = {
  ALGORITHM: "AES-GCM",
  KEY_BYTES: 32,
  IV_BYTES: 12,
  /** Bumped when the sealed layout changes; an older cookie then fails to open and is dropped. */
  VERSION: "v1",
  VERSION_SEPARATOR: ".",
  /** Random bytes of a one-time value (OAuth state, nonce, PKCE verifier): 43 base64url characters. */
  RANDOM_TOKEN_BYTES: 32,
} as const;

/**
 * What a sealed value is for. Each purpose is authenticated with the ciphertext, so a value sealed
 * for one never opens as another: a sign-in cookie cannot be replayed as a session, or back.
 */
export const SEAL_PURPOSES = {
  SESSION: "session",
  OAUTH_STATE: "oauth-state",
  OAUTH_LINK: "oauth-link",
  OAUTH_COMPLETION: "oauth-completion",
} as const;
export type SealPurpose = (typeof SEAL_PURPOSES)[keyof typeof SEAL_PURPOSES];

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
  /** A typed address or a bookmark: no page asked for the navigation. */
  NONE: "none",
} as const;

export const SAFE_METHODS: readonly string[] = ["GET", "HEAD", "OPTIONS"];

/**
 * First path segment (after the locale) of every route under `app/[locale]/(protected)`, derived
 * from the area registry. The proxy redirects these without a session; `RequireAuth` stays as the
 * UX fallback, and `protectedSegments.test.ts` fails when a folder is not registered.
 */
export const PROTECTED_SEGMENTS: readonly string[] = protectedSegments();
