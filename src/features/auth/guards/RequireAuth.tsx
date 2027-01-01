"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AuthenticatedUserProvider } from "../shared/AuthenticatedUserContext";
import { useMe } from "@/entities/auth/auth.queries";
import type { AuthUser } from "@/entities/auth/auth.types";
import { claimLocalData, useSession } from "@/entities/auth/auth.session";
import { usePathname, useRouter } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { CONTAINER_WIDTHS } from "@/ui/layout/Container";
import { PageShell, SCREEN_STATES } from "@/ui/layout/PageShell";

/**
 * Client-side gate for signed-in areas. UX only: `src/proxy.ts` already redirects a request with
 * no valid session cookie before anything renders, and the backend authorizes every request. This
 * covers a session that ends while the page is open.
 */
export function RequireAuth({
  children,
  fallback,
}: {
  children: ReactNode;
  /** What stands here until the account is read; a Server Component, so its shape adds no script. */
  fallback: ReactNode;
}) {
  const t = useTranslations();
  const { signedIn, hydrated } = useSession();
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const returnTo = query ? `${pathname}?${query}` : pathname;
  const signedOut = hydrated && !signedIn;

  // Navigation is an external system: this is a legitimate effect, not derived state.
  useEffect(() => {
    if (signedOut) router.replace({ pathname: AUTH_ROUTES.login, query: { [REDIRECT_PARAM]: returnTo } });
  }, [signedOut, router, returnTo]);

  const state = !hydrated || signedOut ? SCREEN_STATES.LOADING : screenStateOf(me);
  if (state === SCREEN_STATES.READY && me.data)
    // Keyed by account, so screen state of one user is never carried over to the next.
    return (
      <AccountBoundary key={me.data.id} user={me.data} fallback={fallback}>
        {children}
      </AccountBoundary>
    );

  return (
    <main>
      <PageShell
        width={CONTAINER_WIDTHS.DEFAULT}
        state={state}
        loading={fallback}
        error={
          <ErrorState
            title={t("common.states.errorTitle")}
            description={getApiErrorMessage(me.error, t)}
            retryLabel={t("common.actions.retry")}
            onRetry={() => void me.refetch()}
          />
        }
      />
    </main>
  );
}

function AccountBoundary({
  user,
  children,
  fallback,
}: {
  user: AuthUser;
  children: ReactNode;
  fallback: ReactNode;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    void claimLocalData(user.id).then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, [user.id]);

  return ready ? <AuthenticatedUserProvider user={user}>{children}</AuthenticatedUserProvider> : fallback;
}
