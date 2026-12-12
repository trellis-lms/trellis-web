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
const CONFIG_STALE_TIME_MS = Number.POSITIVE_INFINITY;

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
  });
  const cached = useSyncExternalStore(noSubscription, readCachedAuthMethods, serverAuthMethods);
  return data?.authMethods ?? cached;
}
