import { NextResponse, type NextRequest } from "next/server";
import { AUTH_API } from "@/entities/auth/auth.constants";
import type { AuthTokens, AuthUser, SessionView } from "@/entities/auth/auth.types";
import { callBackend, passThrough, problem, PROXY_ERRORS } from "@/shared/api/bff.server";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { toSessionPayload, writeSession } from "@/shared/session/session.server";
import type { SessionPayload } from "@/shared/session/session.types";

export type OpenedSession = { view: SessionView; payload: SessionPayload };

/**
 * Turns the backend's answer to any sign-in (password, Google, account link) into what goes into the
 * session cookie and the user view for the browser. `failure` is ready to hand back as it is.
 */
export async function readSignIn(
  request: NextRequest,
  upstream: Response,
  instance: string,
): Promise<OpenedSession | { failure: Response }> {
  if (!upstream.ok) return { failure: passThrough(upstream) };
  const tokens = (await upstream.json().catch(() => null)) as AuthTokens | null;
  if (!tokens?.accessToken || !tokens.refreshToken) {
    return {
      failure: problem(
        HTTP_STATUS.BAD_GATEWAY,
        PROXY_ERRORS.BAD_RESPONSE,
        "Unexpected backend answer.",
        instance,
      ),
    };
  }

  const me = await callBackend(request, {
    method: HTTP_METHODS.GET,
    path: AUTH_API.ME,
    accessToken: tokens.accessToken,
  });
  if (!me.ok) return { failure: passThrough(me) };

  const payload = toSessionPayload(tokens);
  return {
    payload,
    view: {
      user: (await me.json()) as AuthUser,
      accessExpiresAt: new Date(payload.accessExpiresAt).toISOString(),
      previousSessionReplaced: tokens.previousSessionReplaced ?? false,
    },
  };
}

/** Seals the token pair into the session cookie and answers the user view only: never a token. */
export async function signedInResponse(
  request: NextRequest,
  { view, payload }: OpenedSession,
): Promise<NextResponse> {
  const response = NextResponse.json(view, { headers: { [HTTP_HEADERS.CACHE_CONTROL]: "no-store" } });
  await writeSession(response, request, payload);
  return response;
}
