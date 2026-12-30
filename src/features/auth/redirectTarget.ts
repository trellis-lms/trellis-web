import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { safeRedirectPath, toQueryString } from "@/shared/lib/url";

/** The `redirect` a sign-in may honour: a same-origin path to a released screen, else null. */
export function signInRedirect(raw: string | null | undefined): string | null {
  const path = safeRedirectPath(raw);
  return path && isReleaseRouteAvailable(path) ? path : null;
}

/** Another screen of the sign-in entrance (sign-in, register), keeping where the person was going. */
export const keepingRedirect = (route: string, redirect: string | null): string =>
  `${route}${toQueryString({ [REDIRECT_PARAM]: redirect })}`;
