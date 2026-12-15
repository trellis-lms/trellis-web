import { NextResponse, type NextRequest } from "next/server";
import { AUTH_API } from "@/entities/auth/auth.constants";
import type { AuthTokens, AuthUser, SessionView } from "@/entities/auth/auth.types";
import {
  callBackend,
  guardRequest,
  passThrough,
  problem,
  PROXY_ERRORS,
  postJson,
} from "@/shared/api/bff.server";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { toSessionPayload, writeSession } from "@/shared/session/session.server";

/**
 * Signs in on the backend, seals the token pair into the session cookie and answers with the user
 * view only: the browser never receives a token.
 */
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const refused = guardRequest(request, AUTH_API.LOGIN, { requireJson: true });
  if (refused) return refused;

  const login = await postJson(request, AUTH_API.LOGIN, await request.json().catch(() => ({})));
  if (!login.ok) return passThrough(login);
  const tokens = (await login.json().catch(() => null)) as AuthTokens | null;
  if (!tokens?.accessToken || !tokens.refreshToken) {
    return problem(
      HTTP_STATUS.BAD_GATEWAY,
      PROXY_ERRORS.BAD_RESPONSE,
      "Unexpected backend answer.",
      AUTH_API.LOGIN,
    );
  }

  const me = await callBackend(request, {
    method: HTTP_METHODS.GET,
    path: AUTH_API.ME,
    accessToken: tokens.accessToken,
  });
  if (!me.ok) return passThrough(me);

  const payload = toSessionPayload(tokens);
  const body: SessionView = {
    user: (await me.json()) as AuthUser,
    accessExpiresAt: new Date(payload.accessExpiresAt).toISOString(),
    previousSessionReplaced: tokens.previousSessionReplaced ?? false,
  };
  const response = NextResponse.json(body, { headers: { [HTTP_HEADERS.CACHE_CONTROL]: "no-store" } });
  await writeSession(response, request, payload);
  return response;
}
