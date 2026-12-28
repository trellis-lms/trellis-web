"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCompleteOAuth } from "@/entities/auth/auth.queries";
import {
  OAUTH_COMPLETE_VALUE,
  OAUTH_FAILURES,
  OAUTH_PARAMS,
  toOAuthFailure,
  type OAuthFailure,
} from "@/entities/auth/oauth.constants";
import { EventType, track } from "@/shared/lib/analytics";

/**
 * What the Google callback left on the sign-in page's URL: a sign-in to finish, or why it failed.
 * The markers are read once and taken out of the address bar, so a reload starts clean.
 */
export function useOAuthReturn(): { isCompleting: boolean; failure: OAuthFailure | null } {
  const searchParams = useSearchParams();
  const [arrival] = useState(() => ({
    isComplete: searchParams.get(OAUTH_PARAMS.COMPLETE) === OAUTH_COMPLETE_VALUE,
    failure: toOAuthFailure(searchParams.get(OAUTH_PARAMS.FAILURE)),
  }));
  const completion = useCompleteOAuth();
  const { mutateAsync } = completion;
  const handled = useRef(false);

  // The address bar and a one-time request are external systems. Handled once, even when React
  // runs effects twice: the completion can be asked for a single time.
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const url = new URL(window.location.href);
    url.searchParams.delete(OAUTH_PARAMS.COMPLETE);
    url.searchParams.delete(OAUTH_PARAMS.FAILURE);
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
    if (arrival.isComplete) {
      mutateAsync()
        .then(() => track({ type: EventType.LoginSucceeded }))
        .catch(() => undefined);
    }
  }, [arrival, mutateAsync]);

  return {
    isCompleting: arrival.isComplete && !completion.isSuccess && !completion.isError,
    failure: completion.isError ? OAUTH_FAILURES.FAILED : arrival.failure,
  };
}
