"use client";

import { isRouteOpen } from "@/shared/navigation/appAreas.utils";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { isFeatureDisabled } from "@/shared/api/apiError";
import {
  closedAreasOf,
  DEFAULT_FEATURE_FLAGS,
  readCachedFlags,
  type AreaSwitch,
  type FeatureFlagKey,
} from "@/shared/lib/featureFlags";
import { fetchAppConfig } from "./appConfig.api";
import { readCachedAuthMethods } from "./appConfig.cache";
import { DEFAULT_AUTH_METHODS, DEFAULT_TRANSLATION_ROUTING } from "./appConfig.constants";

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

/**
 * False only once the server has said that it cannot send account mail: until it answers, the forms
 * stay, and the server refuses what it cannot do.
 */
export function useMailAvailable() {
  const { data } = useAppConfig(CONFIG_STALE_TIME_MS);
  return data?.mailAvailable ?? true;
}

/** Which translator the administrator lets each kind of browser use. */
export function useTranslationRouting() {
  const { data } = useAppConfig(CONFIG_STALE_TIME_MS);
  return data?.translation ?? DEFAULT_TRANSLATION_ROUTING;
}

export function useFeatureFlag(key: FeatureFlagKey) {
  const { data } = useAppConfig(Number.POSITIVE_INFINITY);
  const cached = useSyncExternalStore(noSubscription, readCachedFlags, serverFlags);
  return (data?.featureFlags ?? cached)[key];
}

/**
 * The product areas the server has switched off. `isAnswered` is false only until the first answer
 * (or failure) of this page load: a screen that may be switched off waits for it before it reads.
 */
export function useAreaSwitches() {
  const { data, isError, failureCount } = useAppConfig(Number.POSITIVE_INFINITY);
  const cached = useSyncExternalStore(noSubscription, readCachedFlags, serverFlags);
  return {
    closed: closedAreasOf(data?.featureFlags ?? (isError ? undefined : cached)),
    isAnswered: data !== undefined || isError || failureCount > 0,
  };
}

/**
 * Whether a link may lead to `href`: released in this build and in no area that is closed. What a
 * screen that is not a menu (header, footer, home, a button) asks before it offers a way in.
 */
export function useIsRouteOpen(href: string) {
  return isRouteOpen(href, useAreaSwitches().closed);
}

/** Whether one product area is open, for the parts of another area's screen that belong to it. */
export function useIsAreaOpen(area: AreaSwitch) {
  return !useAreaSwitches().closed.has(area);
}

/**
 * A switch went off while this tab was open: the first refused call reads the config again, so
 * menus and screens follow. Mounted once; the refused calls themselves are not retried.
 */
export function useFollowDisabledFeatures() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const follow = (error: unknown) => {
      if (isFeatureDisabled(error))
        void queryClient.invalidateQueries({ queryKey: appConfigKeys.all }, { cancelRefetch: false });
    };
    const offQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") follow(event.action.error);
    });
    const offMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") follow(event.action.error);
    });
    return () => {
      offQueries();
      offMutations();
    };
  }, [queryClient]);
}
