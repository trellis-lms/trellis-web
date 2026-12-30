"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";
import { useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { useLandingHref } from "@/features/shell/useEntryHref";
import { getPathname } from "@/i18n/navigation";

/**
 * Moves a signed-in (or just signed-in) visitor off a sign-in screen. Done in the page and not in
 * the proxy: the cookie can outlive a session the backend ended, which would loop between the proxy
 * and the sign-in redirect; the browser's own session hint is what the app trusts.
 * `redirect` must be checked already (`signInRedirect`). Answers whether the browser is signed in.
 */
export function useLeaveWhenSignedIn(redirect: string | null, isHeld = false): boolean {
  const locale = useLocale();
  const { signedIn, hydrated } = useSession();
  const me = useMe();
  const landing = useLandingHref();
  const target = redirect ?? landing;
  const isSignedIn = hydrated && signedIn;
  const isLeaving = isSignedIn && !isHeld && Boolean(me.data);
  // A full load, not a router move: the router may hold the redirect the target answered while this
  // browser was signed out, and replaying it would leave a blank sign-in page.
  useEffect(() => {
    if (isLeaving) window.location.replace(getPathname({ href: target, locale }));
  }, [isLeaving, locale, target]);
  return isSignedIn;
}
