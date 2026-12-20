"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { PRACTICE_PAGE_SIZE } from "./videoPractice.constants";
import { videoPracticeHistoryApi } from "./videoPractice.api";

/** Query keys of the practice history; invalidate `videoPracticeKeys.all` after an answer is recorded. */
export const videoPracticeKeys = {
  all: ["videoPractice"] as const,
  recent: () => [...videoPracticeKeys.all, "recent"] as const,
  latest: (videoId: string) => [...videoPracticeKeys.all, "latest", videoId] as const,
};

/** Keyset pages of the learner's answers across every video, newest first. */
export function useRecentPractice() {
  return useInfiniteQuery({
    queryKey: videoPracticeKeys.recent(),
    queryFn: ({ signal, pageParam }) =>
      videoPracticeHistoryApi.history({ first: PRACTICE_PAGE_SIZE, after: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
  });
}

/** The newest answer per exercise kind and segment of one video; `isEnabled` waits for the panel to open. */
export function useLatestPractice(videoId: string, isEnabled = true) {
  return useQuery({
    queryKey: videoPracticeKeys.latest(videoId),
    queryFn: ({ signal }) => videoPracticeHistoryApi.latest(videoId, signal),
    enabled: isEnabled,
  });
}
