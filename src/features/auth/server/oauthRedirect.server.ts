import { NextResponse, type NextRequest } from "next/server";
import { AUTH_API } from "@/entities/auth/auth.constants";
import { OAUTH_PARAMS, type OAuthFailure } from "@/entities/auth/oauth.constants";
import type { Locale } from "@/i18n/routing";
import { HTTP_HEADERS, HTTP_STATUS } from "@/shared/constants/http";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { toQueryString, type QueryParams } from "@/shared/lib/url";
import { appOrigin } from "@/shared/session/session.server";

/** Where the provider sends the person back; the backend accepts only registered values. */
export const oauthRedirectUri = (request: NextRequest): string =>
  `${appOrigin(request)}${AUTH_API.OAUTH_CALLBACK}`;

/** A 303 that nothing may cache: these answers set and clear sign-in cookies. */
export function redirectTo(url: string): NextResponse {
  const response = NextResponse.redirect(url, HTTP_STATUS.SEE_OTHER);
  response.headers.set(HTTP_HEADERS.CACHE_CONTROL, "no-store");
  return response;
}

/** A page of this app. Without a locale the proxy picks the person's own. */
export function redirectToPage(
  request: NextRequest,
  path: string,
  locale: Locale | undefined,
  query: QueryParams = {},
): NextResponse {
  const prefix = locale ? `/${locale}` : "";
  return redirectTo(`${appOrigin(request)}${prefix}${path}${toQueryString(query)}`);
}

/** Back to sign-in with a reason from the allow-list, keeping where the person was going. */
export function redirectToFailure(
  request: NextRequest,
  failure: OAuthFailure,
  locale?: Locale,
  redirect?: string | null,
): NextResponse {
  return redirectToPage(request, AUTH_ROUTES.login, locale, {
    [OAUTH_PARAMS.FAILURE]: failure,
    [REDIRECT_PARAM]: redirect,
  });
}
