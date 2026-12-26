"use client";

import { useCallback } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/entities/auth/auth.queries";
import { mistakesApi } from "./mistakes.api";
import { MISTAKE_SORTS, MISTAKE_STATES } from "./mistakes.constants";
import type { MistakeListQuery, MistakeScope, MistakeSource } from "./mistakes.types";

/** Keys per signed-in learner, so a second account on the same tab never reads the first one's. */
export const mistakeKeys = {
  all: ["mistakes"] as const,
  learner: (userId: string) => [...mistakeKeys.all, userId] as const,
  list: (userId: string, query: MistakeListQuery) => [...mistakeKeys.learner(userId), "list", query] as const,
  summary: (userId: string) => [...mistakeKeys.learner(userId), "summary"] as const,
  origins: (userId: string, source: string) => [...mistakeKeys.learner(userId), "origins", source] as const,
  // Outside `learner`: a round keeps the questions it started with while its answers are stored.
  practice: (userId: string, scope: MistakeScope & { entry: string }) =>
    [...mistakeKeys.all, "practice", userId, scope] as const,
};

function useLearnerKey(): string {
  return useMe().data?.id ?? "";
}

export function useMistakeList(query: MistakeListQuery, isEnabled = true) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: mistakeKeys.list(userId, query),
    queryFn: ({ signal }) => mistakesApi.list(query, signal),
    // The page stays while the next one is read.
    placeholderData: keepPreviousData,
    enabled: Boolean(userId) && isEnabled,
  });
}

/** How many are still wrong in a scope; reads the smallest page there is. */
export function useOpenMistakeCount(scope: MistakeScope, isEnabled = true) {
  const list = useMistakeList(
    { ...scope, state: MISTAKE_STATES.OPEN, q: "", sort: MISTAKE_SORTS.RECENT, page: 0, size: 1 },
    isEnabled,
  );
  return list.data?.open ?? 0;
}

export function useMistakeSummary() {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: mistakeKeys.summary(userId),
    queryFn: ({ signal }) => mistakesApi.summary(signal),
    enabled: Boolean(userId),
  });
}

export function useMistakeOrigins(source: MistakeSource | "") {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: mistakeKeys.origins(userId, source),
    queryFn: ({ signal }) => mistakesApi.origins(source, signal),
    enabled: Boolean(userId),
  });
}

/** What one practice round asks, read once when the round is opened. */
export function useMistakeQueue(scope: MistakeScope & { entry: string }) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: mistakeKeys.practice(userId, scope),
    queryFn: ({ signal }) => mistakesApi.practice(scope, signal),
    enabled: Boolean(userId),
    staleTime: Infinity,
    gcTime: 0,
    refetchOnReconnect: false,
  });
}

export function useInvalidateMistakes() {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: mistakeKeys.learner(userId) }),
    [queryClient, userId],
  );
}
