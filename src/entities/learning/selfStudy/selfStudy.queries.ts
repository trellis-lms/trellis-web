"use client";

import { useCallback } from "react";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMe } from "@/entities/auth/auth.queries";
import { useInvalidateReviewProgress } from "@/entities/learning/review/review.queries";
import { isOutcomeUnknown } from "@/shared/hooks/useAttemptKey";
import { CHECK_TIMEOUT_MS } from "@/shared/hooks/useCheckRequest";
import { selfStudyApi } from "./selfStudy.api";
import type { PracticeRunBody, PracticeSetBody } from "./selfStudy.types";

const RUN_RETRIES = 2;

/** Keys per signed-in learner, so a second account on the same tab never reads the first one's sets. */
export const selfStudyKeys = {
  all: ["practiceSets"] as const,
  learner: (userId: string) => [...selfStudyKeys.all, userId] as const,
  lists: (userId: string) => [...selfStudyKeys.learner(userId), "list"] as const,
  list: (userId: string, q: string, first: number) => [...selfStudyKeys.lists(userId), q, first] as const,
  summary: (userId: string) => [...selfStudyKeys.learner(userId), "summary"] as const,
  set: (userId: string, id: string) => [...selfStudyKeys.learner(userId), "set", id] as const,
  progress: (userId: string, id: string) => [...selfStudyKeys.learner(userId), "progress", id] as const,
};

function useLearnerKey(): string {
  return useMe().data?.id ?? "";
}

/** The lists and totals, which any change of a set or of its practice can move. */
function useInvalidateOverview() {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: selfStudyKeys.lists(userId) }),
        queryClient.invalidateQueries({ queryKey: selfStudyKeys.summary(userId) }),
      ]),
    [queryClient, userId],
  );
}

/** For practice recorded outside the practice screens. */
export function useInvalidatePracticeSets() {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: selfStudyKeys.learner(userId) }),
    [queryClient, userId],
  );
}

export function usePracticeSets(q: string, first: number) {
  const userId = useLearnerKey();
  return useInfiniteQuery({
    queryKey: selfStudyKeys.list(userId, q, first),
    queryFn: ({ signal, pageParam }) =>
      selfStudyApi.list({ first, after: pageParam, q: q || undefined }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    // The list stays while the next search is read.
    placeholderData: keepPreviousData,
    enabled: Boolean(userId),
  });
}

export function usePracticeSummary(isEnabled = true) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: selfStudyKeys.summary(userId),
    queryFn: ({ signal }) => selfStudyApi.summary(signal),
    enabled: Boolean(userId) && isEnabled,
  });
}

/**
 * The set an editor works on, read once per opening: it is never refetched behind the typist, so the
 * version it was read at is the one a save sends.
 */
export function usePracticeSet(id: string) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: selfStudyKeys.set(userId, id),
    queryFn: ({ signal }) => selfStudyApi.set(id, signal),
    enabled: Boolean(userId && id),
    staleTime: Infinity,
    gcTime: 0,
    refetchOnReconnect: false,
  });
}

export function usePracticeProgress(id: string) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: selfStudyKeys.progress(userId, id),
    queryFn: ({ signal }) => selfStudyApi.progress(id, signal),
    enabled: Boolean(userId && id),
  });
}

export function useCreatePracticeSet() {
  const invalidate = useInvalidateOverview();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: PracticeSetBody; idempotencyKey: string }) =>
      selfStudyApi.create(body, idempotencyKey),
    onSuccess: invalidate,
  });
}

export function useUpdatePracticeSet() {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  const invalidate = useInvalidateOverview();
  return useMutation({
    mutationFn: ({ id, body, version }: { id: string; body: PracticeSetBody; version: number }) =>
      selfStudyApi.update(id, body, version),
    onSuccess: (view) => {
      queryClient.setQueryData(selfStudyKeys.set(userId, view.id), view);
      void queryClient.invalidateQueries({ queryKey: selfStudyKeys.progress(userId, view.id) });
      void invalidate();
    },
  });
}

export function useDeletePracticeSet() {
  const invalidate = useInvalidateOverview();
  return useMutation({
    mutationFn: (id: string) => selfStudyApi.remove(id),
    onSuccess: () => {
      void invalidate();
    },
  });
}

/**
 * Records a practice. A retry resends the same body, so the same client run id is stored once.
 *
 * @param onError told once the run could not be recorded
 * @param retries none where the learner is waiting for the score and retries by hand
 */
export function useRecordPracticeRun(onError: (error: unknown) => void, retries = RUN_RETRIES) {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  const invalidate = useInvalidateOverview();
  const invalidateStreak = useInvalidateReviewProgress();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: PracticeRunBody }) =>
      selfStudyApi.recordRun(id, body, AbortSignal.timeout(CHECK_TIMEOUT_MS)),
    retry: (failures, error) => failures < retries && isOutcomeUnknown(error),
    onError,
    onSettled: (_run, _error, { id }) => {
      void queryClient.invalidateQueries({ queryKey: selfStudyKeys.progress(userId, id) });
      void invalidate();
      void invalidateStreak();
    },
  });
}
