import { AUTH_API } from "../../src/entities/auth/auth.constants";
import { SESSION_COOKIE_NAMES } from "../../src/shared/session/session.constants";

/**
 * Switches for the specs that need a real backend (TL-115). Unset, `npm run test:e2e` stays in the
 * in-browser mock mode and those specs skip.
 */
export const REAL_BACKEND = process.env.TRELLIS_E2E_REAL_BACKEND === "1";

/** The isolated backend of `e2e/real-backend/compose.yaml`; `TRELLIS_BACKEND_URL` overrides it for web and tests alike. */
const DEFAULT_BACKEND_URL = "http://localhost:18080";
export const BACKEND_ORIGIN = process.env.TRELLIS_BACKEND_URL ?? DEFAULT_BACKEND_URL;

/**
 * Lifetime the isolated backend runs with (`TRELLIS_IDENTITY_ACCESS_TOKEN_TTL=PT15S`). The web host
 * keeps its default estimate (900 s), so an expired token surfaces as a 401 and the refresh path runs.
 */
export const BACKEND_ACCESS_TOKEN_TTL_SECONDS = 15;
export const EXPIRY_MARGIN_MS = 2_000;

/** Plain http dev server: the unprefixed cookie name (`session.cookie` picks it by scheme). */
export const SESSION_COOKIE = SESSION_COOKIE_NAMES.INSECURE_DEV;

/** Native tokens start with these prefixes (backend `docs/guide/running.md`). */
export const TOKEN_PATTERN = /tr_(?:at|rt)_/;

export const WRONG_PASSWORD = "not-the-password-0";
export const UNKNOWN_ACCOUNT = { email: "nobody-here@example.test", password: "not-the-password-1" } as const;

export const FOREIGN_ORIGIN = "https://other-site.example.test";

export const BACKEND_LOGIN_URL = `${BACKEND_ORIGIN}${AUTH_API.LOGIN}`;
