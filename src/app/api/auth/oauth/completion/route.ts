import { NextResponse, type NextRequest } from "next/server";
import { AUTH_API, AUTH_ERRORS } from "@/entities/auth/auth.constants";
import type { AuthUser, SessionView } from "@/entities/auth/auth.types";
import { completionCookie } from "@/features/auth/server/oauthCookies.server";
import { callBackend, guardRequest, passThrough, problem } from "@/shared/api/bff.server";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { readSession } from "@/shared/session/session.server";

/**
 * Tells the page about the session the Google callback put into the cookie: a redirect cannot set
 * the browser's own signed-in hint. Answers what a password sign-in answers, once.
 */
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const refused = guardRequest(request, AUTH_API.OAUTH_COMPLETION, { requireJson: true });
  if (refused) return refused;

  const source = await view(request);
  const response = new NextResponse(source.body, { status: source.status, headers: source.headers });
  completionCookie.clear(response, request);
  return response;
}

async function view(request: NextRequest): Promise<Response> {
  const pending = await completionCookie.read(request);
  const session = await readSession(request);
  if (!pending || !session) {
    return problem(
      HTTP_STATUS.UNAUTHORIZED,
      AUTH_ERRORS.OAUTH_SIGN_IN_REJECTED,
      "No sign-in to complete.",
      AUTH_API.OAUTH_COMPLETION,
    );
  }
  const me = await callBackend(request, {
    method: HTTP_METHODS.GET,
    path: AUTH_API.ME,
    accessToken: session.accessToken,
  });
  if (!me.ok) return passThrough(me);
  const body: SessionView = {
    user: (await me.json()) as AuthUser,
    accessExpiresAt: new Date(session.accessExpiresAt).toISOString(),
    previousSessionReplaced: pending.previousSessionReplaced,
    keptSession: pending.keptSession,
  };
  return NextResponse.json(body, { headers: { [HTTP_HEADERS.CACHE_CONTROL]: "no-store" } });
}
