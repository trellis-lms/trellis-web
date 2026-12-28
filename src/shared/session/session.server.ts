import type { NextRequest, NextResponse } from "next/server";
import { accessTokenTtlSeconds, publicOrigin, sessionSecrets } from "@/shared/api/backend";
import { FETCH_HEADERS, HTTP_PROTOCOL, HTTPS_PROTOCOL } from "@/shared/constants/http";
import {
  SESSION_COOKIE_MAX_AGE_SECONDS,
  SESSION_COOKIE_NAMES,
  SESSION_COOKIE_PATH,
} from "./session.constants";
import { sealSession, unsealSession } from "./session.crypto";
import type { SessionPayload } from "./session.types";

const MS_PER_SECOND = 1000;

/**
 * Server-side half of the session cookie: which name and flags to use, and reading and writing it.
 * Only route handlers and the proxy import this; the browser never sees the cookie's content.
 */

/**
 * https is decided by the browser-facing request, not by the Node hop: behind a TLS-terminating
 * load balancer the hop is plain http and only the forwarded header says otherwise.
 */
export function isSecureRequest(request: NextRequest): boolean {
  const forwarded = request.headers.get(FETCH_HEADERS.FORWARDED_PROTO)?.split(",")[0]?.trim();
  return (forwarded ?? request.nextUrl.protocol.replace(":", "")) === HTTPS_PROTOCOL;
}

/** The one place the cookie name is chosen: prefixed over https, a dev name over plain http. */
export function sessionCookieName(request: NextRequest): string {
  return isSecureRequest(request) ? SESSION_COOKIE_NAMES.SECURE : SESSION_COOKIE_NAMES.INSECURE_DEV;
}

/** `scheme://host` the browser addressed, for comparing against a request's `Origin`. */
export function appOrigin(request: NextRequest): string {
  const configured = publicOrigin();
  if (configured) return configured;
  const host =
    request.headers.get(FETCH_HEADERS.FORWARDED_HOST)?.split(",")[0]?.trim() ??
    request.headers.get(FETCH_HEADERS.HOST) ??
    request.nextUrl.host;
  return `${isSecureRequest(request) ? HTTPS_PROTOCOL : HTTP_PROTOCOL}://${host}`;
}

/** The session in the request's cookie, or null when absent, tampered with or sealed by an unknown key. */
export async function readSession(request: NextRequest): Promise<SessionPayload | null> {
  const secrets = sessionSecrets();
  const value = request.cookies.get(sessionCookieName(request))?.value;
  if (!secrets || !value) return null;
  return unsealSession(value, secrets.all);
}

/** For every cookie only this host reads: never a page script, never another site's write. */
export const hostCookieAttributes = (request: NextRequest) => ({
  httpOnly: true,
  secure: isSecureRequest(request),
  sameSite: "lax" as const,
  path: SESSION_COOKIE_PATH,
});

export async function writeSession(
  response: NextResponse,
  request: NextRequest,
  payload: SessionPayload,
): Promise<void> {
  const secrets = sessionSecrets();
  if (!secrets) throw new Error("Session secret is not configured.");
  response.cookies.set(sessionCookieName(request), await sealSession(payload, secrets.current), {
    ...hostCookieAttributes(request),
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
  });
}

export function clearSession(response: NextResponse, request: NextRequest): void {
  response.cookies.set(sessionCookieName(request), "", { ...hostCookieAttributes(request), maxAge: 0 });
}

/** What goes into the cookie for a token pair the backend just issued. */
export function toSessionPayload(
  tokens: { accessToken: string; refreshToken: string },
  signedInAt: number | undefined = Date.now(),
): SessionPayload {
  return {
    signedInAt,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    accessExpiresAt: Date.now() + accessTokenTtlSeconds() * MS_PER_SECOND,
  };
}
