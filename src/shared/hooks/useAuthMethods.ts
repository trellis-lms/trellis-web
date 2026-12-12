"use client";

import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import {
  DEFAULT_AUTH_METHODS,
  fetchAppConfig,
  featureFlagKeys,
  readCachedAuthMethods,
  type AuthMethods,
} from "@/shared/lib/featureFlags";

/** Auth methods are served alongside feature flags in `GET /api/app-config`. */
// An administrator changes these while other people have the sign-in screen open.
const CONFIG_STALE_TIME_MS = 60_000;

const noSubscription = () => () => {};
const serverAuthMethods = () => DEFAULT_AUTH_METHODS;

/**
 * Enabled sign-in methods. Order of preference: the server's answer, the last answer cached in
 * localStorage, the safe default (`{ password: true, google: false }`).
 */
export function useAuthMethods(): AuthMethods {
  const { data } = useQuery({
    queryKey: featureFlagKeys.all,
    queryFn: ({ signal }) => fetchAppConfig(signal),
    staleTime: CONFIG_STALE_TIME_MS,
    refetchOnWindowFocus: true,
  });
  const cached = useSyncExternalStore(noSubscription, readCachedAuthMethods, serverAuthMethods);
  return data?.authMethods ?? cached;
}
