/**
 * Fixed HTTP vocabulary shared by the client (`shared/api/http.ts`) and the mock backend,
 * which has to read and write the same headers and codes the real backend does.
 */
export const HTTP_HEADERS = {
  /** The browser's device token; only the BFF sets it, from its own cookie. */
  DEVICE: "Trellis-Device",
  INTERNAL_KEY: "X-Internal-Key",
  USER_ID: "X-User-Id",
  /** What proves a guest of an exam link; set by the BFF from its cookie, never by the browser. */
  GUEST_KEY: "X-Trellis-Guest-Key",
  CACHE_CONTROL: "Cache-Control",
  AUTHORIZATION: "Authorization",
  CONTENT_TYPE: "Content-Type",
  CONTENT_LENGTH: "Content-Length",
  RETRY_AFTER: "Retry-After",
  ACCEPT_LANGUAGE: "Accept-Language",
  IDEMPOTENCY_KEY: "Idempotency-Key",
  IF_MATCH: "If-Match",
  FORWARDED_FOR: "X-Forwarded-For",
  ACCEL_BUFFERING: "X-Accel-Buffering",
  /** Names the preview lens a request runs under; sent only by calls made inside a preview. */
  PREVIEW: "Trellis-Preview",
} as const;

/**
 * Headers by which a client or an intermediary claims a client address. The proxy never forwards
 * any of them as received: the backend's per-client quotas key on the address it derives from them.
 */
export const CLIENT_ADDRESS_HEADERS = [
  "x-forwarded-for",
  "x-real-ip",
  "forwarded",
  "cf-connecting-ip",
  "true-client-ip",
] as const;

export const MEDIA_TYPES = {
  JSON: "application/json",
  PROBLEM_JSON: "application/problem+json",
  /** Matches `application/json`, `application/problem+json` and any `; charset=` suffix. */
  JSON_SUBTYPE: "json",
  EVENT_STREAM: "text/event-stream",
} as const;

/** `Authorization: Bearer <token>`: the prefix, including its space. */
export const BEARER_PREFIX = "Bearer ";

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  SEE_OTHER: 303,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  GONE: 410,
  PRECONDITION_FAILED: 412,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
} as const;

export const HTTP_METHODS = {
  GET: "GET",
  HEAD: "HEAD",
  POST: "POST",
  PUT: "PUT",
  PATCH: "PATCH",
  DELETE: "DELETE",
} as const;
export type HttpMethod = (typeof HTTP_METHODS)[keyof typeof HTTP_METHODS];

/**
 * RFC 7807 `type` URIs the client branches on. Only VALIDATION matters to the UI: it is the
 * one problem whose `detail` is written for the user and safe to show verbatim.
 */
export const PROBLEM_TYPES = {
  VALIDATION: "urn:trellis:problem:validation",
} as const;

/** Error codes of the platform edge that every screen must know, whichever entity made the call. */
export const PLATFORM_ERROR_CODES = {
  MAINTENANCE_MODE: "MAINTENANCE_MODE",
  /** A write under "preview as student": the backend refuses it, and the screen has nothing to report. */
  PREVIEW_READ_ONLY: "PREVIEW_READ_ONLY",
  /** The server has switched the feature off; the endpoint answers 404 with this code. */
  FEATURE_DISABLED: "FEATURE_DISABLED",
} as const;

/** Request headers the BFF reads to tell where a write came from and whether the hop is https. */
export const FETCH_HEADERS = {
  ORIGIN: "Origin",
  SEC_FETCH_SITE: "Sec-Fetch-Site",
  HOST: "Host",
  FORWARDED_HOST: "X-Forwarded-Host",
  FORWARDED_PROTO: "X-Forwarded-Proto",
  COOKIE: "Cookie",
  SET_COOKIE: "Set-Cookie",
} as const;

export const HTTP_PROTOCOL = "http";
export const HTTPS_PROTOCOL = "https";
