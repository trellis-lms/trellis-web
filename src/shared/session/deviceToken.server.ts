import { NextResponse, type NextRequest } from "next/server";
import { DEVICE_COOKIE } from "./session.constants";
import { hostCookieAttributes, isSecureRequest } from "./session.server";

/** The token of this browser, and whether the answer still has to hand it the cookie. */
export type DeviceToken = { value: string; isNew: boolean };

const cookieName = (request: NextRequest) =>
  isSecureRequest(request) ? DEVICE_COOKIE.SECURE_NAME : DEVICE_COOKIE.INSECURE_DEV_NAME;

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(DEVICE_COOKIE.TOKEN_BYTES));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

/** The cookie's token, or a new one for a browser that has none (or a mangled one). */
export function deviceTokenOf(request: NextRequest): DeviceToken {
  const kept = request.cookies.get(cookieName(request))?.value;
  return kept && DEVICE_COOKIE.TOKEN_PATTERN.test(kept)
    ? { value: kept, isNew: false }
    : { value: randomToken(), isNew: true };
}

/** Puts a new token in the cookie on the way out; an existing one is left alone. */
export function keepDeviceToken(request: NextRequest, response: Response, token: DeviceToken): Response {
  if (!token.isNew) return response;
  const next = response instanceof NextResponse ? response : new NextResponse(response.body, response);
  next.cookies.set(cookieName(request), token.value, {
    ...hostCookieAttributes(request),
    maxAge: DEVICE_COOKIE.MAX_AGE_SECONDS,
  });
  return next;
}
