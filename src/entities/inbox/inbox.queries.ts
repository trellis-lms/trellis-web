"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/apiError";
import { useApiErrorHandler } from "@/shared/api/errors";
import { PLATFORM_ERROR_CODES } from "@/shared/constants/http";
import { inboxApi } from "./inbox.api";
import { INBOX_COUNT_POLL_MS } from "./inbox.constants";
import type { InboxListParams } from "./inbox.types";

export const inboxKeys = {
  all: ["inbox"] as const,
  count: () => [...inboxKeys.all, "count"] as const,
  list: (params: InboxListParams) => [...inboxKeys.all, "list", params] as const,
};

/** The count behind the badge: re-read on focus and on a timer, whatever the live stream does. */
export function useInboxUnreadCount() {
  return useQuery({
    queryKey: inboxKeys.count(),
    queryFn: ({ signal }) => inboxApi.unreadCount(signal),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: INBOX_COUNT_POLL_MS,
  });
}

export function useInboxItems(params: InboxListParams, { enabled = true }: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: inboxKeys.list(params),
    queryFn: ({ signal, pageParam }) => inboxApi.list(params, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    // Every opening of the bell or the page reads afresh: the items may have changed unseen.
    staleTime: 0,
    enabled,
  });
}

/** Both read marks change the list and the count; a preview's refusal is expected and stays silent. */
function useReadMark<T>(mark: (value: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  const handleError = useApiErrorHandler();
  return useMutation({
    mutationFn: mark,
    onError: (error) => {
      if (error instanceof ApiError && error.code === PLATFORM_ERROR_CODES.PREVIEW_READ_ONLY) return;
      handleError(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: inboxKeys.all }),
  });
}

export const useMarkInboxItemRead = () => useReadMark(inboxApi.markRead);

export const useMarkInboxReadUntil = () => useReadMark(inboxApi.markReadUntil);
