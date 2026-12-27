"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan, useMe } from "@/entities/auth/auth.queries";
import { useApiErrorHandler } from "@/shared/api/errors";
import { guidesApi } from "./guides.api";
import { GUIDE_ROLES, GUIDE_STATES, type GuideRole, type GuideState } from "./guides.constants";
import { forgetLegacyGuides, readLegacyGuides } from "./guides.legacy";
import type { ApiGuideRole, GuidePreference } from "./guides.types";

export const guideKeys = {
  all: ["guides"] as const,
  list: (userId: string) => [...guideKeys.all, userId] as const,
};

const API_ROLES: Record<GuideRole, ApiGuideRole> = {
  [GUIDE_ROLES.TEACHER]: "TEACHER",
  [GUIDE_ROLES.STUDENT]: "STUDENT",
};

const sameGuide = (a: GuidePreference, role: ApiGuideRole, key: string) => a.role === role && a.key === key;

/**
 * The stored choices, after moving over what this browser still remembers. If that move fails, the
 * remembered guides stay closed here and the next load tries again.
 */
async function loadGuides(userId: string, isTeacher: boolean, signal: AbortSignal) {
  const { items } = await guidesApi.list(signal);
  const legacy = readLegacyGuides(userId);
  const mine = legacy.filter((guide) => guide.role !== GUIDE_ROLES.TEACHER || isTeacher);
  forgetLegacyGuides(legacy.filter((guide) => !mine.includes(guide)));
  if (!mine.length) return items;

  const hidden = mine.map((guide) => ({ role: API_ROLES[guide.role], key: guide.key }));
  try {
    const imported = await guidesApi.importHidden(hidden);
    forgetLegacyGuides(mine);
    return imported.items;
  } catch {
    const missing = hidden.filter((guide) => !items.some((item) => sameGuide(item, guide.role, guide.key)));
    return [...items, ...missing.map((guide) => ({ ...guide, enabled: false }))];
  }
}

export function useGuidePreferences() {
  const userId = useMe().data?.id ?? "";
  const isTeacher = useCan().can(PERMISSIONS.TEACH);
  return useQuery({
    queryKey: guideKeys.list(userId),
    queryFn: ({ signal }) => loadGuides(userId, isTeacher, signal),
    enabled: Boolean(userId),
  });
}

function useSetGuide() {
  const userId = useMe().data?.id ?? "";
  const queryClient = useQueryClient();
  const onError = useApiErrorHandler();
  const queryKey = guideKeys.list(userId);
  return useMutation({
    mutationFn: ({ role, key, enabled }: { role: GuideRole; key: string; enabled: boolean }) =>
      guidesApi.set(API_ROLES[role], key, enabled),
    // Closing a guide must take effect under the finger, not after the round trip.
    onMutate: async ({ role, key, enabled }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<GuidePreference[]>(queryKey);
      if (previous) {
        const apiRole = API_ROLES[role];
        queryClient.setQueryData<GuidePreference[]>(queryKey, [
          ...previous.filter((item) => !sameGuide(item, apiRole, key)),
          { role: apiRole, key, enabled },
        ]);
      }
      return { previous };
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      onError(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}

function stateOf(items: readonly GuidePreference[] | undefined, role: GuideRole, key: string): GuideState {
  const stored = items?.find((item) => sameGuide(item, API_ROLES[role], key));
  if (!stored) return GUIDE_STATES.DEFAULT;
  return stored.enabled ? GUIDE_STATES.ON : GUIDE_STATES.OFF;
}

/** One guide's switch. Until `isReady`, nothing is known: show no guide. */
export function useGuide(role: GuideRole, key: string) {
  const query = useGuidePreferences();
  const { mutate } = useSetGuide();
  const setEnabled = useCallback((enabled: boolean) => mutate({ role, key, enabled }), [mutate, role, key]);
  return { isReady: query.data !== undefined, state: stateOf(query.data, role, key), setEnabled };
}
