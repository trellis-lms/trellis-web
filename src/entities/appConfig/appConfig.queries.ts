"use client";

import { RELEASE_FEATURES } from "@/shared/lib/releaseFeatures";
import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { DEFAULT_FEATURE_FLAGS, readCachedFlags, type FeatureFlagKey } from "@/shared/lib/featureFlags";
import { fetchAppConfig } from "./appConfig.api";
import { readCachedAuthMethods } from "./appConfig.cache";
import { DEFAULT_AUTH_METHODS } from "./appConfig.constants";

export const appConfigKeys = { all: ["appConfig"] as const };

// Administrators can change sign-in methods while the login screen is open.
const CONFIG_STALE_TIME_MS = 60_000;
function useAppConfig(staleTime: number) {
  return useQuery({
    queryKey: appConfigKeys.all,
    queryFn: ({ signal }) => fetchAppConfig(signal),
    refetchOnWindowFocus: true,
    staleTime,
  });
}

const noSubscription = () => () => {};
const serverAuthMethods = () => DEFAULT_AUTH_METHODS;
const serverFlags = () => DEFAULT_FEATURE_FLAGS;

export function useAuthMethods() {
  const { data } = useAppConfig(CONFIG_STALE_TIME_MS);
  const cached = useSyncExternalStore(noSubscription, readCachedAuthMethods, serverAuthMethods);
  return data?.authMethods ?? cached;
}

export function useFeatureFlag(key: FeatureFlagKey) {
  const { data } = useAppConfig(Number.POSITIVE_INFINITY);
  const cached = useSyncExternalStore(noSubscription, readCachedFlags, serverFlags);
  return (key !== "videoStudy" || RELEASE_FEATURES.video) && (data?.featureFlags ?? cached)[key];
}
