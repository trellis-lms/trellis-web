"use client";

import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { landingForPermissions } from "./landing";

/** Where the signed-in user starts: derived from the area registry, so a closed area is never linked. */
export function useLandingHref(): string {
  const { closed } = useAreaSwitches();
  return landingForPermissions(useMe().data?.permissions ?? [], closed);
}

/** Where a "get started" button leads: the app when signed in, sign-in (which lands there) when not. */
export function useEntryHref(): string {
  const { signedIn } = useSession();
  const landing = useLandingHref();
  return signedIn ? landing : AUTH_ROUTES.login;
}
