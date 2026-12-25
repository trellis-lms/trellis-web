import type { NextRequest, NextResponse } from "next/server";
import { hostCookieAttributes, isSecureRequest } from "./session.server";

/**
 * The key a guest of an exam link holds, kept per link code in a cookie page scripts cannot read.
 * It is the guest's only way back to their paper, so it lives as long as browsers allow.
 */
const GUEST_COOKIE_PREFIX = {
  SECURE: "__Host-trellis-guest-",
  INSECURE_DEV: "trellis-guest-",
} as const;
const GUEST_COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;
const LINK_CODE = /^[A-Z0-9]{1,12}$/;

/** A code typed with a dash or in lower case is the same link; undefined when it is no code at all. */
export function normalizeLinkCode(input: string): string | undefined {
  const code = input.toUpperCase().replace(/[\s-]/g, "");
  return LINK_CODE.test(code) ? code : undefined;
}

const cookieName = (request: NextRequest, code: string) =>
  (isSecureRequest(request) ? GUEST_COOKIE_PREFIX.SECURE : GUEST_COOKIE_PREFIX.INSECURE_DEV) + code;

export const readGuestKey = (request: NextRequest, code: string): string | undefined =>
  request.cookies.get(cookieName(request, code))?.value || undefined;

export function writeGuestKey(response: NextResponse, request: NextRequest, code: string, key: string) {
  response.cookies.set(cookieName(request, code), key, {
    ...hostCookieAttributes(request),
    maxAge: GUEST_COOKIE_MAX_AGE_SECONDS,
  });
}

export function clearGuestKey(response: NextResponse, request: NextRequest, code: string) {
  response.cookies.set(cookieName(request, code), "", { ...hostCookieAttributes(request), maxAge: 0 });
}
