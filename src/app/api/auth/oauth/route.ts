import type { NextRequest, NextResponse } from "next/server";
import { AUTH_API, AUTH_ERRORS } from "@/entities/auth/auth.constants";
import {
  OAUTH_COMPLETE_VALUE,
  OAUTH_FAILURES,
  OAUTH_PARAMS,
  oauthFailureOfCode,
  PROVIDER_ACCESS_DENIED,
  type OAuthFailure,
} from "@/entities/auth/oauth.constants";
import {
  completionCookie,
  linkCookie,
  signInCookies,
  type PendingCompletion,
  type PendingSignIn,
} from "@/features/auth/server/oauthCookies.server";
import {
  oauthRedirectUri,
  redirectToFailure,
  redirectToPage,
} from "@/features/auth/server/oauthRedirect.server";
import { readSignIn } from "@/features/auth/server/signIn.server";
import { errorCodeOf, postJson } from "@/shared/api/bff.server";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { randomToken } from "@/shared/session/session.crypto";
import { readSession, writeSession } from "@/shared/session/session.server";

/**
 * Where the provider sends the browser back. Exchanges the code, opens the session and hands over to
 * a page. Nothing here may log the URL: it carries the authorization code.
 */
export const dynamic = "force-dynamic";

type LinkRequired = { linkToken?: unknown; email?: unknown; expiresAt?: unknown };

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get(OAUTH_PARAMS.STATE) ?? "";
  const pending = await signInCookies.read(request, state);
  const response = await answer(request, pending);
  // Single use, whatever happened: a replayed callback finds nothing to match. A callback that
  // matches nothing consumes nothing, so another tab's attempt stays.
  if (pending) signInCookies.clear(response, request, state);
  return response;
}

async function answer(request: NextRequest, pending: PendingSignIn | null): Promise<NextResponse> {
  const params = request.nextUrl.searchParams;
  const fail = (failure: OAuthFailure) =>
    redirectToFailure(request, failure, pending?.locale, pending?.redirect);

  if (!pending) return fail(OAUTH_FAILURES.EXPIRED);
  const providerError = params.get(OAUTH_PARAMS.ERROR);
  if (providerError) {
    return fail(providerError === PROVIDER_ACCESS_DENIED ? OAUTH_FAILURES.CANCELLED : OAUTH_FAILURES.FAILED);
  }
  const code = params.get(OAUTH_PARAMS.CODE);
  if (!code) return fail(OAUTH_FAILURES.FAILED);

  // Signed in from another tab since this attempt began: opening a second session could put a
  // different account under the pages already open. Keep the one there is and say so.
  const current = await readSession(request);
  if (current?.signedInAt !== undefined && current.signedInAt >= pending.startedAt) {
    return takeOver(request, pending, { previousSessionReplaced: false, keptSession: true });
  }

  const upstream = await postJson(request, AUTH_API.OAUTH_SIGN_IN, {
    code,
    codeVerifier: pending.codeVerifier,
    nonce: pending.nonce,
    redirectUri: oauthRedirectUri(request),
  });
  const signIn = await readSignIn(request, upstream, AUTH_API.OAUTH_CALLBACK);
  if ("failure" in signIn) return refused(request, pending, await signIn.failure.text());

  const response = await takeOver(request, pending, {
    previousSessionReplaced: signIn.view.previousSessionReplaced,
    keptSession: false,
  });
  await writeSession(response, request, signIn.payload);
  linkCookie.clear(response, request);
  return response;
}

/** To the sign-in page, which takes over the session in the cookie. */
async function takeOver(
  request: NextRequest,
  pending: PendingSignIn,
  completion: PendingCompletion,
): Promise<NextResponse> {
  const response = redirectToPage(request, AUTH_ROUTES.login, pending.locale, {
    [OAUTH_PARAMS.COMPLETE]: OAUTH_COMPLETE_VALUE,
    [REDIRECT_PARAM]: pending.redirect,
  });
  await completionCookie.write(response, request, completion);
  return response;
}

/** The backend said no: either the account must be linked first, or back to sign-in with a reason. */
async function refused(request: NextRequest, pending: PendingSignIn, text: string): Promise<NextResponse> {
  const code = errorCodeOf(text);
  if (code === AUTH_ERRORS.OAUTH_LINK_REQUIRED) {
    const { linkToken, email, expiresAt } = JSON.parse(text) as LinkRequired;
    if (typeof linkToken === "string" && typeof email === "string") {
      const response = redirectToPage(request, AUTH_ROUTES.linkAccount, pending.locale);
      const lapses = typeof expiresAt === "string" ? Date.parse(expiresAt) : Number.NaN;
      await linkCookie.write(
        response,
        request,
        { id: randomToken(), linkToken, email, redirect: pending.redirect },
        Number.isNaN(lapses) ? undefined : lapses,
      );
      return response;
    }
  }
  return redirectToFailure(request, oauthFailureOfCode(code), pending.locale, pending.redirect);
}
