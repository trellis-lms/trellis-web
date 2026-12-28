import { AUTH_ERRORS } from "./auth.constants";

/** Query parameters of the Google sign-in navigations. */
export const OAUTH_PARAMS = {
  /** On the start route: the language to come back in. */
  LOCALE: "locale",
  /** On the callback, as the provider names them (RFC 6749). */
  CODE: "code",
  STATE: "state",
  ERROR: "error",
  /** On the sign-in page: the callback succeeded and the browser finishes the sign-in. */
  COMPLETE: "oauth",
  /** On the sign-in page: why the sign-in failed, as one of `OAUTH_FAILURES`. */
  FAILURE: "oauthError",
} as const;

export const OAUTH_COMPLETE_VALUE = "complete";

/** The provider's `error` value when the person declined (RFC 6749 §4.1.2.1). */
export const PROVIDER_ACCESS_DENIED = "access_denied";

/** The only reasons the sign-in page shows; anything else in its URL is ignored. */
export const OAUTH_FAILURES = {
  CANCELLED: "cancelled",
  EXPIRED: "expired",
  FAILED: "failed",
  EMAIL_NOT_VERIFIED: "emailNotVerified",
  DISABLED: "accountDisabled",
  METHOD_DISABLED: "methodDisabled",
  CONFLICT: "accountConflict",
  BUSY: "busy",
  UNAVAILABLE: "unavailable",
} as const;
export type OAuthFailure = (typeof OAUTH_FAILURES)[keyof typeof OAUTH_FAILURES];

const FAILURE_BY_CODE: Readonly<Record<string, OAuthFailure>> = {
  [AUTH_ERRORS.OAUTH_EMAIL_NOT_VERIFIED]: OAUTH_FAILURES.EMAIL_NOT_VERIFIED,
  [AUTH_ERRORS.USER_DISABLED]: OAUTH_FAILURES.DISABLED,
  [AUTH_ERRORS.AUTH_METHOD_DISABLED]: OAUTH_FAILURES.METHOD_DISABLED,
  [AUTH_ERRORS.OAUTH_ACCOUNT_CONFLICT]: OAUTH_FAILURES.CONFLICT,
  [AUTH_ERRORS.RATE_LIMITED]: OAUTH_FAILURES.BUSY,
  [AUTH_ERRORS.OAUTH_PROVIDER_UNAVAILABLE]: OAUTH_FAILURES.UNAVAILABLE,
  [AUTH_ERRORS.SERVER_OVERLOADED]: OAUTH_FAILURES.UNAVAILABLE,
  [AUTH_ERRORS.AUTH_PROVIDER_NOT_CONFIGURED]: OAUTH_FAILURES.UNAVAILABLE,
  [AUTH_ERRORS.OAUTH_REDIRECT_URI_NOT_ALLOWED]: OAUTH_FAILURES.UNAVAILABLE,
};

export const oauthFailureOfCode = (code: string | undefined): OAuthFailure =>
  (code ? FAILURE_BY_CODE[code] : undefined) ?? OAUTH_FAILURES.FAILED;

/** The failure a URL value names, or null for anything else. */
export const toOAuthFailure = (raw: string | null): OAuthFailure | null =>
  Object.values(OAUTH_FAILURES).find((failure) => failure === raw) ?? null;
