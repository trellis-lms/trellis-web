import { NextResponse, type NextRequest } from "next/server";
import { AUTH_API, AUTH_ERRORS } from "@/entities/auth/auth.constants";
import type { AuthTokens, RefreshView } from "@/entities/auth/auth.types";
import {
  errorCodeOf,
  guardRequest,
  passThrough,
  problem,
  PROXY_ERRORS,
  postJson,
} from "@/shared/api/bff.server";
import { HTTP_HEADERS, HTTP_STATUS } from "@/shared/constants/http";
import { SESSION_ERRORS } from "@/shared/session/session.constants";
import { clearSession, readSession, toSessionPayload, writeSession } from "@/shared/session/session.server";

/**
 * Rotates the token pair held in the cookie. Only the browser calls this, once at a time (a Web
 * Lock in `http.ts`), because the backend treats a reused refresh token as replay and revokes the
 * whole session. The proxy never refreshes on its own for the same reason.
 */
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const refused = guardRequest(request, AUTH_API.REFRESH, { requireJson: true });
  if (refused) return refused;

  const session = await readSession(request);
  if (!session) {
    const response = NextResponse.json(
      { status: HTTP_STATUS.UNAUTHORIZED, code: SESSION_ERRORS.NO_SESSION, detail: "No session." },
      { status: HTTP_STATUS.UNAUTHORIZED },
    );
    clearSession(response, request);
    return response;
  }

  const upstream = await postJson(request, AUTH_API.REFRESH, { refreshToken: session.refreshToken });
  if (!upstream.ok) {
    const text = await upstream.text();
    const answer = passThrough(upstream, text);
    const code = errorCodeOf(text);
    // A superseded token means a sibling tab already rotated it: the cookie that tab received is
    // newer than this one, so keep what the browser has. Server errors say nothing about the session.
    const sessionEnded =
      (upstream.status === HTTP_STATUS.UNAUTHORIZED || upstream.status === HTTP_STATUS.FORBIDDEN) &&
      code !== AUTH_ERRORS.REFRESH_TOKEN_SUPERSEDED;
    if (!sessionEnded) return answer;
    const ended = new NextResponse(answer.body, { status: answer.status, headers: answer.headers });
    clearSession(ended, request);
    return ended;
  }

  const tokens = (await upstream.json().catch(() => null)) as AuthTokens | null;
  if (!tokens?.accessToken || !tokens.refreshToken) {
    return problem(
      HTTP_STATUS.BAD_GATEWAY,
      PROXY_ERRORS.BAD_RESPONSE,
      "Unexpected backend answer.",
      AUTH_API.REFRESH,
    );
  }
  const payload = toSessionPayload(tokens, session.signedInAt ?? 0);
  const body: RefreshView = { accessExpiresAt: new Date(payload.accessExpiresAt).toISOString() };
  const response = NextResponse.json(body, { headers: { [HTTP_HEADERS.CACHE_CONTROL]: "no-store" } });
  await writeSession(response, request, payload);
  return response;
}
