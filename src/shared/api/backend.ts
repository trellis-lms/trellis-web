/**
 * Where the backend lives, read at **runtime** on the server. Never a `NEXT_PUBLIC_` value: those
 * are baked into the bundle at build time, which would tie an image to one environment and break
 * "build once, promote by retag" (docs/architecture/delivery.md).
 *
 * The browser never needs this: it calls same-origin `/api/...`, which the proxy route
 * (`src/app/api/[...path]/route.ts`) forwards here.
 */
export const BACKEND_URL_ENV = "TRELLIS_BACKEND_URL";

/** Backend origin without a trailing slash, or undefined when not configured (e.g. mock-only dev). */
export function backendOrigin(): string | undefined {
  // Bracket access keeps Next from inlining the value at build time.
  const raw = process.env[BACKEND_URL_ENV]?.trim();
  return raw ? raw.replace(/\/+$/, "") : undefined;
}

/**
 * Key material for the encrypted session cookie: base64 of 32 random bytes
 * (`openssl rand -base64 32`). Server only, never `NEXT_PUBLIC_`; a missing value makes every
 * `/api` call answer 503 rather than run without a session.
 */
export const SESSION_SECRET_ENV = "TRELLIS_SESSION_SECRET";

/** The key before a rotation, accepted for decryption only; remove it once old cookies lapse. */
export const SESSION_SECRET_PREVIOUS_ENV = "TRELLIS_SESSION_SECRET_PREVIOUS";

/**
 * Lifetime of an access token as the backend issues it (`trellis.identity.access-token-ttl`).
 * The backend returns no expiry, so the BFF derives the one it tells the browser from this.
 */
export const ACCESS_TOKEN_TTL_ENV = "TRELLIS_ACCESS_TOKEN_TTL_SECONDS";
const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

/**
 * Public origin of this app (`https://app.example.test`), optional. The CSRF check compares a
 * write's `Origin` with it; unset, the origin is rebuilt from `X-Forwarded-Proto/Host`, which a
 * proxy in front must then set. Set it whenever the host sits behind a proxy that does not.
 */
export const PUBLIC_ORIGIN_ENV = "TRELLIS_PUBLIC_ORIGIN";

/** The configured public origin without a trailing slash, or undefined when not set. */
export function publicOrigin(): string | undefined {
  const raw = process.env[PUBLIC_ORIGIN_ENV]?.trim();
  return raw ? raw.replace(/\/+$/, "") : undefined;
}

export type SessionSecrets = {
  current: string;
  /** Tried in order when opening a cookie: the current key, then the previous one. */
  all: readonly string[];
};

/** The cookie keys, or undefined when `TRELLIS_SESSION_SECRET` is not set. */
export function sessionSecrets(): SessionSecrets | undefined {
  // Bracket access keeps Next from inlining the value at build time.
  const current = process.env[SESSION_SECRET_ENV]?.trim();
  if (!current) return undefined;
  const previous = process.env[SESSION_SECRET_PREVIOUS_ENV]?.trim();
  return { current, all: previous ? [current, previous] : [current] };
}

export function accessTokenTtlSeconds(): number {
  const raw = Number(process.env[ACCESS_TOKEN_TTL_ENV]);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_ACCESS_TOKEN_TTL_SECONDS;
}

/**
 * Name of the request header that the hosting platform sets with the real client address and that
 * a client cannot spoof (for example `cf-connecting-ip` on Cloudflare Workers). Unset means the
 * proxy forwards no client address, so the backend sees the proxy's own address.
 */
export const CLIENT_IP_HEADER_ENV = "TRELLIS_CLIENT_IP_HEADER";

/** Lower-cased trusted client-address header name, or undefined when not configured. */
export function trustedClientIpHeader(): string | undefined {
  const raw = process.env[CLIENT_IP_HEADER_ENV]?.trim().toLowerCase();
  return raw ? raw : undefined;
}
