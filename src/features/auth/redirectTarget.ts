import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { safeRedirectPath } from "@/shared/lib/url";

/** The `redirect` a sign-in may honour: a same-origin path to a released screen, else null. */
export function signInRedirect(raw: string | null | undefined): string | null {
  const path = safeRedirectPath(raw);
  return path && isReleaseRouteAvailable(path) ? path : null;
}
