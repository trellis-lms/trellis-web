import type { NextRequest } from "next/server";
import { hasLocale } from "next-intl";
import { AUTH_API } from "@/entities/auth/auth.constants";
import { OAUTH_FAILURES, OAUTH_PARAMS, oauthFailureOfCode } from "@/entities/auth/oauth.constants";
import { signInRedirect } from "@/features/auth/redirectTarget";
import { signInCookies } from "@/features/auth/server/oauthCookies.server";
import { oauthRedirectUri, redirectTo, redirectToFailure } from "@/features/auth/server/oauthRedirect.server";
import { routing } from "@/i18n/routing";
import { sessionSecrets } from "@/shared/api/backend";
import { errorCodeOf, postJson } from "@/shared/api/bff.server";
import { FETCH_HEADERS, HTTPS_PROTOCOL } from "@/shared/constants/http";
import { REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { FETCH_SITE } from "@/shared/session/session.constants";
import { codeChallengeOf, randomToken } from "@/shared/session/session.crypto";

/**
 * The top-level navigation behind "Continue with Google": makes the one-time values, keeps them in a
 * sealed cookie and sends the browser to the provider.
 */
export const dynamic = "force-dynamic";

/** The path is kept in a cookie per attempt, and all of them travel in one request header. */
const MAX_REDIRECT_LENGTH = 512;
/** Another site must not be able to start a sign-in in this browser. */
const ALLOWED_FETCH_SITES: readonly string[] = [FETCH_SITE.SAME_ORIGIN, FETCH_SITE.NONE];

const isHttps = (url: unknown): url is string =>
  typeof url === "string" && URL.canParse(url) && new URL(url).protocol === `${HTTPS_PROTOCOL}:`;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const requested = params.get(OAUTH_PARAMS.LOCALE);
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const wanted = signInRedirect(params.get(REDIRECT_PARAM));
  const redirect = wanted && wanted.length <= MAX_REDIRECT_LENGTH ? wanted : null;
  const fail = (failure: Parameters<typeof redirectToFailure>[1]) =>
    redirectToFailure(request, failure, locale, redirect);

  if (!sessionSecrets()) return fail(OAUTH_FAILURES.UNAVAILABLE);
  const fetchSite = request.headers.get(FETCH_HEADERS.SEC_FETCH_SITE);
  if (fetchSite && !ALLOWED_FETCH_SITES.includes(fetchSite)) return fail(OAUTH_FAILURES.FAILED);

  const state = randomToken();
  const nonce = randomToken();
  const codeVerifier = randomToken();
  const upstream = await postJson(request, AUTH_API.OAUTH_AUTHORIZATION, {
    redirectUri: oauthRedirectUri(request),
    state,
    nonce,
    codeChallenge: await codeChallengeOf(codeVerifier),
  });
  if (!upstream.ok) return fail(oauthFailureOfCode(errorCodeOf(await upstream.text())));
  const body = (await upstream.json().catch(() => null)) as { authorizationUrl?: unknown } | null;
  const authorizationUrl = body?.authorizationUrl;
  if (!isHttps(authorizationUrl)) return fail(OAUTH_FAILURES.FAILED);

  const response = redirectTo(authorizationUrl);
  const startedAt = Date.now();
  await signInCookies.write(response, request, {
    startedAt,
    state,
    nonce,
    codeVerifier,
    locale,
    redirect,
  });
  return response;
}
