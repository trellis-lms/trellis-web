import { ApiError, NETWORK_ERROR_STATUS } from "@/shared/api/apiError";
import { backendOrigin } from "@/shared/api/backend";
import {
  HTTP_HEADERS,
  HTTP_METHODS,
  HTTP_STATUS,
  MEDIA_TYPES,
  PLATFORM_ERROR_CODES,
  type HttpMethod,
} from "@/shared/constants/http";
import { buildUrl, type PathParams, type QueryParams } from "@/shared/lib/url";
import type { ApiErrorBody } from "@/shared/types/api.types";

/**
 * The HTTP client: the only module allowed to call `fetch` (lint rule local/no-raw-fetch).
 * It holds no token: the BFF keeps them in an httpOnly cookie and adds the bearer header itself.
 * What this file owns is the refresh, run from the browser (see `refreshSession`), then it parses
 * the body and throws `ApiError`. Entities wrap it in typed functions (`<domain>.api.ts`).
 */

/** Named cross-tab lock: every tab of the origin queues on it before rotating the refresh token. */
const REFRESH_LOCK_NAME = "trellis-session-refresh";

/**
 * In the browser, requests stay same-origin (`/api/...`) and reach the backend through the proxy
 * route; on the server (Server Components, route handlers) they go straight to the backend origin
 * read at runtime. No backend URL is baked into the build.
 */
function baseUrl(): string {
  return typeof window === "undefined" ? (backendOrigin() ?? "") : "";
}

/**
 * What the client needs from the auth domain. Asked of an adapter rather than decided here:
 * `shared/` must not import `entities/`, and a copy of the auth error codes kept in this file
 * is a copy nothing checks against the real backend.
 */
export type AuthAdapter = {
  /** Whether this browser believes it is signed in; a signed-out call is never refreshed. */
  isSignedIn: () => boolean;
  /** Epoch ms the BFF expects the access token to lapse, or null when signed out. */
  accessExpiresAt: () => number | null;
  /** Epoch ms from which to refresh ahead of expiry (`refreshTiming.ts`), or null for never. */
  refreshDueAt: () => number | null;
  /** Whether a 401 with this error code means "token is stale" rather than "you may not". */
  isRefreshable: (code: string) => boolean;
  /** Whether a 401 with this error code means the session is over and refreshing cannot help. */
  endsSession: (code: string) => boolean;
  /**
   * Ask the BFF to rotate the token pair; it stores the result in the cookie. Throws when the
   * session cannot continue, and returns normally when a sibling window already rotated it.
   */
  refresh: () => Promise<void>;
  /**
   * Called once when the session is over for good: drop local state and send the user to sign in.
   * `code` is the error code that ended it, when the backend gave one.
   */
  onSessionEnd: (code?: string) => void;
};

let auth: AuthAdapter | null = null;

/** Wires the auth domain into the client. Called once, from `entities/auth/auth.session.ts`. */
export function configureAuth(adapter: AuthAdapter): void {
  auth = adapter;
}

let onMaintenanceMode: (() => void) | null = null;

/**
 * Wires the maintenance gate in. `shared/` cannot import the entity that owns the query, so the
 * entity hands over a callback that makes the gate re-read the state.
 */
export function configureMaintenanceSignal(listener: () => void): void {
  onMaintenanceMode = listener;
}

/** Window used when the 503 carries no usable `Retry-After`; matches the backend's own default. */
const MAINTENANCE_SIGNAL_DEFAULT_MS = 30_000;
const MS_PER_SECOND = 1000;
let maintenanceSignalUntil = 0;

/**
 * Many queries fail together when the mode flips, so the signal fires at most once per
 * `Retry-After` window: one status refetch is enough for the gate to react.
 */
function signalMaintenance(response: Response, code: string): void {
  if (response.status !== HTTP_STATUS.SERVICE_UNAVAILABLE || code !== PLATFORM_ERROR_CODES.MAINTENANCE_MODE) {
    return;
  }
  const now = Date.now();
  if (now < maintenanceSignalUntil) return;
  const seconds = Number(response.headers.get(HTTP_HEADERS.RETRY_AFTER));
  maintenanceSignalUntil =
    now + (Number.isFinite(seconds) && seconds > 0 ? seconds * MS_PER_SECOND : MAINTENANCE_SIGNAL_DEFAULT_MS);
  onMaintenanceMode?.();
}

export type RequestOptions = {
  /** Interpolated into `:name` placeholders in the url. Never string-concat a URL. */
  pathParams?: PathParams;
  /** Serialized to a query string; undefined/null/"" entries are dropped. */
  params?: QueryParams;
  /** Pass React Query's `signal` so a cancelled query aborts in flight. */
  signal?: AbortSignal;
  /** Skip the refresh: login, register, refresh itself. */
  anonymous?: boolean;
  headers?: Record<string, string>;
  /**
   * Runs this one request under a preview lens (`Trellis-Preview`). A per-call option, never global
   * state, so no request outside a preview can carry the header by accident.
   */
  previewId?: string;
  /** Resolve a successful answer as a `Blob` (a file to download) instead of parsing it. */
  asBlob?: boolean;
  /** Lets a request outlive the page (a `pagehide` save); the browser caps such a body at 64 KiB. */
  keepalive?: boolean;
  /** Next.js fetch extensions; only meaningful when called from a Server Component. */
  cache?: RequestCache;
  next?: { revalidate?: number | false; tags?: string[] };
};

type FullRequest = RequestOptions & {
  method: HttpMethod;
  url: string;
  body?: unknown;
};

async function parseBody(response: Response): Promise<unknown> {
  if (
    response.status === HTTP_STATUS.NO_CONTENT ||
    response.headers.get(HTTP_HEADERS.CONTENT_LENGTH) === "0"
  ) {
    return undefined;
  }
  const contentType = response.headers.get(HTTP_HEADERS.CONTENT_TYPE) ?? "";
  if (!contentType.includes(MEDIA_TYPES.JSON_SUBTYPE)) return response.text();
  try {
    return await response.json();
  } catch {
    // A body that claims JSON but is not (a proxy error page) is not worth crashing over.
    return undefined;
  }
}

async function readBody<T>(response: Response, req: FullRequest): Promise<T> {
  return (req.asBlob ? await response.blob() : await parseBody(response)) as T;
}

function asErrorBody(body: unknown): ApiErrorBody | undefined {
  return typeof body === "object" && body !== null ? (body as ApiErrorBody) : undefined;
}

/** Only the seconds form: the backend never answers with a date. */
function retryAfterOf(response: Response): number | undefined {
  const seconds = Number(response.headers.get(HTTP_HEADERS.RETRY_AFTER));
  return Number.isInteger(seconds) && seconds > 0 ? seconds : undefined;
}

function toApiError(response: Response, body: unknown): ApiError {
  const errorBody = asErrorBody(body);
  return new ApiError(
    errorBody?.detail ?? errorBody?.title ?? `Request failed with status ${response.status}`,
    response.status,
    errorBody,
    retryAfterOf(response),
  );
}

const isFormData = (body: unknown): body is FormData =>
  typeof FormData !== "undefined" && body instanceof FormData;

/**
 * A `FormData` body goes through untouched: `fetch` writes its own
 * `multipart/form-data; boundary=...` header, and a hand-set Content-Type (or
 * `JSON.stringify`, which turns it into `{}`) breaks the upload. A `FormData` can be sent
 * twice, so the refresh replay below works for uploads as well.
 */
async function send(req: FullRequest): Promise<Response> {
  const form = isFormData(req.body);
  const headers: Record<string, string> = {
    ...(req.body === undefined || form ? {} : { [HTTP_HEADERS.CONTENT_TYPE]: MEDIA_TYPES.JSON }),
    ...(req.previewId ? { [HTTP_HEADERS.PREVIEW]: req.previewId } : {}),
    ...req.headers,
  };
  let body: BodyInit | undefined;
  if (req.body !== undefined) body = form ? (req.body as FormData) : JSON.stringify(req.body);

  try {
    return await fetch(buildUrl(baseUrl(), req.url, req.pathParams, req.params), {
      method: req.method,
      signal: req.signal,
      cache: req.cache,
      keepalive: req.keepalive,
      next: req.next,
      headers,
      body,
    });
  } catch (cause) {
    // An abort is the caller's decision (React Query cancelling); let it through unchanged.
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiError("Network request failed", NETWORK_ERROR_STATUS);
  }
}

let refreshInFlight: Promise<void> | null = null;

/**
 * Runs `work` alone across every tab of this browser. The backend treats a reused refresh token as
 * replay and revokes the session, and the BFF cannot lock across instances or isolates, so the
 * browser is the one place that can serialize refreshes. Without Web Locks (old browsers, insecure
 * contexts) only the in-tab single flight below remains.
 */
function withRefreshLock(work: () => Promise<void>): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.locks) return work();
  return navigator.locks.request(REFRESH_LOCK_NAME, work);
}

/**
 * Rotates the session once, however many requests ask at the same time. `staleExpiry` is the
 * expiry the caller saw when it decided to refresh: if it differs once the lock is ours, another
 * tab already refreshed while this one waited, so refreshing again would only burn a token.
 */
function refreshSession(adapter: AuthAdapter, staleExpiry: number | null): Promise<void> {
  refreshInFlight ??= withRefreshLock(async () => {
    const current = adapter.accessExpiresAt();
    if (current !== null && current !== staleExpiry) return;
    try {
      await adapter.refresh();
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      if (error.status === HTTP_STATUS.UNAUTHORIZED || error.status === HTTP_STATUS.FORBIDDEN) {
        adapter.onSessionEnd(error.code);
      }
      throw error;
    }
  }).finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

export async function request<T>(req: FullRequest): Promise<T> {
  const adapter = req.anonymous || !auth?.isSignedIn() ? null : auth;
  const expiryAtSend = adapter?.accessExpiresAt() ?? null;
  // Refresh a little early, so a request rarely has to fail with a 401 first.
  const dueAt = adapter?.refreshDueAt() ?? null;
  if (adapter && dueAt !== null && Date.now() >= dueAt) {
    await refreshSession(adapter, expiryAtSend);
  }

  let response = await send(req);
  if (response.ok) return readBody<T>(response, req);

  const body = await parseBody(response);
  const code = asErrorBody(body)?.code ?? "";
  signalMaintenance(response, code);
  if (adapter && response.status === HTTP_STATUS.UNAUTHORIZED && adapter.endsSession(code)) {
    adapter.onSessionEnd(code);
  }
  if (!adapter || response.status !== HTTP_STATUS.UNAUTHORIZED || !adapter.isRefreshable(code)) {
    throw toApiError(response, body);
  }

  await refreshSession(adapter, expiryAtSend);
  response = await send(req);
  if (response.ok) return readBody<T>(response, req);

  // Still refused with a fresh token: this session is over, not merely stale.
  const retryBody = await parseBody(response);
  const retryCode = asErrorBody(retryBody)?.code ?? "";
  signalMaintenance(response, retryCode);
  if (response.status === HTTP_STATUS.UNAUTHORIZED) adapter.onSessionEnd(retryCode);
  throw toApiError(response, retryBody);
}

/**
 * Sends bytes to a presigned storage URL. It carries no app session and needs none: the signature
 * in the URL is the permission, and the headers must be exactly the ones that were signed.
 */
export async function putPresigned(url: string, body: Blob, headers: Record<string, string>): Promise<void> {
  let response: Response;
  try {
    response = await fetch(url, { method: HTTP_METHODS.PUT, headers, body });
  } catch {
    throw new ApiError("Network request failed", NETWORK_ERROR_STATUS);
  }
  if (!response.ok)
    throw new ApiError(`Storage refused the upload with status ${response.status}`, response.status);
}

export const get = <T>(url: string, opts: RequestOptions = {}): Promise<T> =>
  request<T>({ method: HTTP_METHODS.GET, url, ...opts });

export const post = <T>(url: string, body?: unknown, opts: RequestOptions = {}): Promise<T> =>
  request<T>({ method: HTTP_METHODS.POST, url, body, ...opts });

export const put = <T>(url: string, body?: unknown, opts: RequestOptions = {}): Promise<T> =>
  request<T>({ method: HTTP_METHODS.PUT, url, body, ...opts });

export const patch = <T>(url: string, body?: unknown, opts: RequestOptions = {}): Promise<T> =>
  request<T>({ method: HTTP_METHODS.PATCH, url, body, ...opts });

export const del = <T>(url: string, opts: RequestOptions = {}): Promise<T> =>
  request<T>({ method: HTTP_METHODS.DELETE, url, ...opts });
