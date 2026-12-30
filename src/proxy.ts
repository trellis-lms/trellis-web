import { isReleaseRouteAvailable } from "./shared/lib/releaseFeatures";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { LOCALES, routing } from "./i18n/routing";
import { MOCK_DOMAIN, mockedDomains } from "./mocks/domains";
import { AUTH_ROUTES, REDIRECT_PARAM } from "./shared/constants/routes/auth.routes";
import { deviceTokenOf, keepDeviceToken } from "./shared/session/deviceToken.server";
import { EXAM_LINK_ROUTES } from "./shared/constants/routes/examLink.routes";
import { PROTECTED_SEGMENTS } from "./shared/session/session.constants";
import { clearSession, readSession, sessionCookieName } from "./shared/session/session.server";

// With the auth mock the session is a localStorage stand-in for the cookie, which this proxy cannot see.
const AUTH_MOCKED = mockedDomains().has(MOCK_DOMAIN.AUTH);

/** The public exam link, where a guest starts a timed paper. */
const EXAM_LINK_SEGMENT = EXAM_LINK_ROUTES.exam("").split("/")[1];

const intlMiddleware = createMiddleware(routing);

const isLocale = (segment: string | undefined): segment is (typeof LOCALES)[number] =>
  LOCALES.some((locale) => locale === segment);

/**
 * Two jobs. Redirects `/` and un-prefixed paths to a locale (from the cookie, then
 * Accept-Language). And keeps a signed-out visitor from ever rendering a protected page: without a
 * session cookie that opens with the current key (absent, tampered, or sealed by an old key), the
 * request is redirected to sign-in before anything renders. This is UX, not authorization: a
 * cookie that opens may still hold a session the backend has ended, which `RequireAuth` and the
 * backend's 401 handle, and the backend decides every call.
 */
export default async function proxy(request: NextRequest) {
  if (!isReleaseRouteAvailable(request.nextUrl.pathname)) {
    return new NextResponse(null, { status: 404 });
  }
  const [locale, section] = request.nextUrl.pathname.split("/").filter(Boolean);
  if (
    !AUTH_MOCKED &&
    isLocale(locale) &&
    section &&
    PROTECTED_SEGMENTS.includes(section) &&
    !(await readSession(request))
  ) {
    const returnTo = request.nextUrl.pathname.slice(`/${locale}`.length) + request.nextUrl.search;
    const login = new URL(`/${locale}${AUTH_ROUTES.login}`, request.url);
    login.searchParams.set(REDIRECT_PARAM, returnTo);
    const response = NextResponse.redirect(login);
    // A cookie that no longer opens is dead weight; drop it so the sign-in page starts clean.
    if (request.cookies.has(sessionCookieName(request))) clearSession(response, request);
    return response;
  }
  const response = intlMiddleware(request);
  // Handed out with the page as well as by the BFF: a page's first API calls run side by side, and
  // each would otherwise make its own token.
  return PROTECTED_SEGMENTS.includes(section ?? "") || section === EXAM_LINK_SEGMENT
    ? keepDeviceToken(request, response, deviceTokenOf(request))
    : response;
}

export const config = {
  // Include dotted dynamic route parameters so release gates also cover those URLs.
  matcher: [
    "/((?!api|_next|_vercel|images/|videos/|onboarding/|static/|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
