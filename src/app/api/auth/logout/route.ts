import { NextResponse, type NextRequest } from "next/server";
import { AUTH_API } from "@/entities/auth/auth.constants";
import { guardRequest, postJson } from "@/shared/api/bff.server";
import { HTTP_HEADERS, HTTP_STATUS } from "@/shared/constants/http";
import { clearSession, readSession } from "@/shared/session/session.server";

/**
 * Revokes the session on the backend with the refresh token from the cookie, then expires the
 * cookie. A backend failure still clears the cookie: the user asked to leave this browser.
 */
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const refused = guardRequest(request, AUTH_API.LOGOUT, { requireJson: true });
  if (refused) return refused;

  const session = await readSession(request);
  if (session) await postJson(request, AUTH_API.LOGOUT, { refreshToken: session.refreshToken });

  const response = new NextResponse(null, {
    status: HTTP_STATUS.NO_CONTENT,
    headers: { [HTTP_HEADERS.CACHE_CONTROL]: "no-store" },
  });
  clearSession(response, request);
  return response;
}
