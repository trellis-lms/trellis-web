import type { NextRequest } from "next/server";
import { isIP } from "node:net";
import { LOCALES } from "@/i18n/routing";
import { backendOrigin, sessionSecrets, trustedClientIpHeader } from "@/shared/api/backend";
import {
  BEARER_PREFIX,
  CLIENT_ADDRESS_HEADERS,
  FETCH_HEADERS,
  HTTP_HEADERS,
  HTTP_METHODS,
  HTTP_STATUS,
  MEDIA_TYPES,
} from "@/shared/constants/http";
import { SESSION_ERRORS } from "@/shared/session/session.constants";
import { isAllowedWrite } from "@/shared/session/session.origin";
import { appOrigin } from "@/shared/session/session.server";
import type { ApiErrorBody } from "@/shared/types/api.types";

/**
 * Server-side half of the BFF: how a request from the browser becomes a request to the backend.
 * The only server code that calls the backend, shared by the `/api/**` proxy and the auth routes
 * (lint rule local/no-raw-fetch lists this file next to `http.ts`).
 */

export const API_PREFIX = "/api";
const PROXY_TIMEOUT_MS = 30_000;

/** Wire codes for failures that happen in the web host itself, not in the backend. */
export const PROXY_ERRORS = {
  NOT_CONFIGURED: "WEB_PROXY_NOT_CONFIGURED",
  UNREACHABLE: "WEB_PROXY_UNREACHABLE",
  BAD_RESPONSE: "WEB_PROXY_BAD_RESPONSE",
  PATH_REFUSED: "WEB_PROXY_PATH_REFUSED",
} as const;

/**
 * Backend paths only this host's own routes may call: their answers carry tokens, which the
 * catch-all proxy would hand to page JavaScript.
 */
const BFF_ONLY_PREFIXES = [
  ["auth", "login"],
  ["auth", "refresh"],
  ["auth", "oauth"],
  ["auth", "temporary-password"],
] as const;

/** `encodeURIComponent` leaves these as they are, and `new URL` in `callBackend` resolves them. */
const DOT_SEGMENTS: readonly string[] = [".", ".."];

/** The calls that make the backend send mail, written in the language `Accept-Language` names. */
const MAIL_PATHS: readonly string[] = [
  "/api/auth/register",
  "/api/auth/resend-verification",
  "/api/auth/forgot-password",
];

/** On a mail call only a language of this app goes through, so nothing else picks the mail's words. */
function keepKnownLanguage(headers: Headers, path: string): void {
  if (!MAIL_PATHS.includes(path)) return;
  const language = headers.get(HTTP_HEADERS.ACCEPT_LANGUAGE);
  if (!LOCALES.some((locale) => locale === language)) headers.delete(HTTP_HEADERS.ACCEPT_LANGUAGE);
}

/**
 * Whether the catch-all must not forward these decoded segments: a path to a backend token answer
 * (`%6Cogin` misses the dedicated route and lands here), or one with a dot segment. A segment may
 * hold a slash, a backslash or a `;` parameter, so it is read as the most lenient server would.
 */
export function isRefusedPath(segments: readonly string[]): boolean {
  const parts = segments
    .flatMap((segment) => segment.split(/[/\\]/))
    .map((part) => part.split(";", 1)[0] ?? "")
    .filter(Boolean);
  return (
    parts.some((part) => DOT_SEGMENTS.includes(part)) ||
    BFF_ONLY_PREFIXES.some((prefix) => prefix.every((part, index) => parts[index] === part))
  );
}

/**
 * Never forwarded to the backend. Hop-by-hop headers (RFC 9110 §7.6.1) and ones fetch recomputes;
 * `origin`, because the browser's origin is this web host and the backend's CORS allow-list would
 * reject it although this hop is server-to-server; the internal-key and user-id headers, which only
 * trusted services may set; the guest key and the device token, which come from their cookies; and the credentials: the BFF alone decides who the caller is, so a
 * client-supplied `Authorization` is dropped and no cookie (the session one included) is forwarded;
 * and every client-supplied client-address header, which is spoofable: the backend keys its per-client
 * quotas on the address it derives from them (the trusted one is set again in `callBackend`).
 */
const REQUEST_HEADERS_DROPPED = [
  "host",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
  "content-length",
  FETCH_HEADERS.ORIGIN,
  HTTP_HEADERS.INTERNAL_KEY,
  HTTP_HEADERS.USER_ID,
  HTTP_HEADERS.GUEST_KEY,
  HTTP_HEADERS.DEVICE,
  HTTP_HEADERS.AUTHORIZATION,
  FETCH_HEADERS.COOKIE,
  ...CLIENT_ADDRESS_HEADERS,
].map((name) => name.toLowerCase());

/** `content-encoding` goes because Node's fetch has already decompressed the body. */
const RESPONSE_HEADERS_DROPPED = [
  "connection",
  "keep-alive",
  "transfer-encoding",
  "content-encoding",
  "content-length",
  HTTP_HEADERS.INTERNAL_KEY,
  HTTP_HEADERS.USER_ID,
  // The backend never sets a cookie on the browser's behalf: the session cookie is the BFF's own.
  FETCH_HEADERS.SET_COOKIE,
].map((name) => name.toLowerCase());

/**
 * The client address to tell the backend, taken only from the platform-set header named by
 * TRELLIS_CLIENT_IP_HEADER and only when it is a single valid IP. Anything else sends none, so a
 * client can neither pick its own quota bucket nor share one with everybody behind a proxy.
 */
function trustedClientAddress(request: NextRequest): string | undefined {
  const name = trustedClientIpHeader();
  const value = name ? request.headers.get(name)?.trim() : undefined;
  return value && isIP(value) !== 0 ? value : undefined;
}

export function problem(status: number, code: string, detail: string, instance: string): Response {
  const body: ApiErrorBody = { status, code, detail, instance };
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      [HTTP_HEADERS.CONTENT_TYPE]: MEDIA_TYPES.PROBLEM_JSON,
      [HTTP_HEADERS.CACHE_CONTROL]: "no-store",
    },
  });
}

export function jsonResponse(body: unknown, status: number = HTTP_STATUS.OK): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      [HTTP_HEADERS.CONTENT_TYPE]: MEDIA_TYPES.JSON,
      [HTTP_HEADERS.CACHE_CONTROL]: "no-store",
    },
  });
}

/** The backend's answer, minus what must not reach the browser, never cached. */
export function passThrough(upstream: Response, body: BodyInit | null = upstream.body): Response {
  const headers = new Headers(upstream.headers);
  for (const name of RESPONSE_HEADERS_DROPPED) headers.delete(name);
  headers.set(HTTP_HEADERS.CACHE_CONTROL, "no-store");
  return new Response(body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
}

/**
 * A server-sent event stream handed to the browser as it arrives. `no-transform` keeps Next's and a
 * CDN's compression from holding events back; `X-Accel-Buffering` tells an nginx in front not to.
 */
export function passThroughStream(upstream: Response): Response {
  const response = passThrough(upstream);
  if (!response.headers.get(HTTP_HEADERS.CONTENT_TYPE)?.startsWith(MEDIA_TYPES.EVENT_STREAM)) return response;
  response.headers.set(HTTP_HEADERS.CACHE_CONTROL, "no-cache, no-transform");
  response.headers.set(HTTP_HEADERS.ACCEL_BUFFERING, "no");
  return response;
}

/** The `code` of a problem body, or undefined when the body is not one (a proxy error page). */
export function errorCodeOf(text: string): string | undefined {
  try {
    const parsed: unknown = JSON.parse(text);
    const code = typeof parsed === "object" && parsed !== null ? (parsed as ApiErrorBody).code : undefined;
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

type GuardOptions = {
  /** The body is JSON: refuses a form post, which a cross-site page can send without a preflight. */
  requireJson?: boolean;
};

/**
 * Checks every request the BFF acts on: the session key exists (fail closed otherwise), an unsafe
 * method comes from this app's own origin (CSRF), and, for the auth routes, the body is JSON.
 * Returns the refusal to send, or undefined to go on.
 */
export function guardRequest(
  request: NextRequest,
  instance: string,
  { requireJson = false }: GuardOptions = {},
): Response | undefined {
  if (!sessionSecrets()) {
    return problem(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      SESSION_ERRORS.NOT_CONFIGURED,
      "Session not configured.",
      instance,
    );
  }
  const allowed = isAllowedWrite({
    method: request.method,
    origin: request.headers.get(FETCH_HEADERS.ORIGIN),
    fetchSite: request.headers.get(FETCH_HEADERS.SEC_FETCH_SITE),
    appOrigin: appOrigin(request),
  });
  if (!allowed) {
    return problem(
      HTTP_STATUS.FORBIDDEN,
      SESSION_ERRORS.CROSS_SITE_REFUSED,
      "Cross-site request refused.",
      instance,
    );
  }
  const contentType = request.headers.get(HTTP_HEADERS.CONTENT_TYPE) ?? "";
  if (requireJson && !contentType.toLowerCase().startsWith(MEDIA_TYPES.JSON)) {
    return problem(
      HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE,
      SESSION_ERRORS.JSON_REQUIRED,
      "A JSON body is required.",
      instance,
    );
  }
  return undefined;
}

type BackendCall = {
  method: string;
  /** Path under the backend origin, already encoded. */
  path: string;
  search?: string;
  body?: BodyInit | null;
  /** Sent as `Authorization: Bearer`; the only way a token reaches the backend. */
  accessToken?: string;
  /** Set for a body this host wrote itself: the browser's own request may carry no type. */
  contentType?: string;
  /** Sent as the guest key header; the only way a guest's key reaches the backend. */
  guestKey?: string;
  /** Sent as the device header; the only way the device token reaches the backend. */
  deviceToken?: string;
  /**
   * The answer is an open stream: the timeout covers only the wait for its headers, and the backend
   * call is dropped when the browser goes away.
   */
  isStream?: boolean;
};

type CallLimit = { signal: AbortSignal; headersArrived: () => void };

/** `AbortSignal.timeout` would also cut a stream's body off, so a stream gets its own limit. */
function callLimit(request: NextRequest, isStream: boolean): CallLimit {
  if (!isStream) return { signal: AbortSignal.timeout(PROXY_TIMEOUT_MS), headersArrived: () => {} };
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, PROXY_TIMEOUT_MS);
  request.signal.addEventListener("abort", abort, { once: true });
  if (request.signal.aborted) abort();
  return { signal: controller.signal, headersArrived: () => clearTimeout(timer) };
}

/**
 * One call to the backend with the browser's headers minus the dropped ones. Answers a problem
 * response (503, 502) instead of throwing, so callers can hand it straight back.
 */
export async function callBackend(request: NextRequest, call: BackendCall): Promise<Response> {
  const instance = request.nextUrl.pathname;
  const origin = backendOrigin();
  if (!origin) {
    return problem(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      PROXY_ERRORS.NOT_CONFIGURED,
      "Backend not configured.",
      instance,
    );
  }
  const target = new URL(call.path, origin);
  if (call.search) target.search = call.search;

  const headers = new Headers(request.headers);
  const clientAddress = trustedClientAddress(request);
  for (const name of REQUEST_HEADERS_DROPPED) headers.delete(name);
  keepKnownLanguage(headers, call.path);
  if (clientAddress) headers.set(HTTP_HEADERS.FORWARDED_FOR, clientAddress);
  if (call.accessToken) headers.set(HTTP_HEADERS.AUTHORIZATION, `${BEARER_PREFIX}${call.accessToken}`);
  if (call.guestKey) headers.set(HTTP_HEADERS.GUEST_KEY, call.guestKey);
  if (call.deviceToken) headers.set(HTTP_HEADERS.DEVICE, call.deviceToken);
  const hasBody = call.body !== undefined && call.body !== null;
  if (!hasBody) headers.delete(HTTP_HEADERS.CONTENT_TYPE);
  else if (call.contentType) headers.set(HTTP_HEADERS.CONTENT_TYPE, call.contentType);

  const limit = callLimit(request, call.isStream === true);
  try {
    return await fetch(target, {
      method: call.method,
      headers,
      body: hasBody ? call.body : undefined,
      // Required by Node's fetch to stream a request body.
      ...(hasBody && call.body instanceof ReadableStream ? { duplex: "half" } : {}),
      redirect: "manual",
      cache: "no-store",
      signal: limit.signal,
    } as RequestInit);
  } catch {
    return problem(HTTP_STATUS.BAD_GATEWAY, PROXY_ERRORS.UNREACHABLE, "Backend unreachable.", instance);
  } finally {
    limit.headersArrived();
  }
}

/** A JSON POST to the backend, for the auth routes. */
export function postJson(
  request: NextRequest,
  path: string,
  body: unknown,
  accessToken?: string,
): Promise<Response> {
  return callBackend(request, {
    method: HTTP_METHODS.POST,
    path,
    body: JSON.stringify(body),
    contentType: MEDIA_TYPES.JSON,
    accessToken,
  });
}
