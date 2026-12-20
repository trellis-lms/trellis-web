"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { notificationApi } from "./notification.api";
import type { NotificationContent, NotificationListParams } from "./notification.types";

/** Query keys for the notification domain; invalidate `notificationKeys.all` after any notification mutation. */
export const notificationKeys = {
  all: ["notification"] as const,
  lists: () => [...notificationKeys.all, "list"] as const,
  list: (params: NotificationListParams) => [...notificationKeys.lists(), params] as const,
  details: () => [...notificationKeys.all, "detail"] as const,
  detail: (notificationCode: string) => [...notificationKeys.details(), notificationCode] as const,
  /** The REST view with its version, read by the edit form. */
  view: (notificationCode: string) => [...notificationKeys.all, "view", notificationCode] as const,
};

/** Keyset pages: `fetchNextPage()` appends the next page; there is no page number to jump to. */
export function useNotifications(params: NotificationListParams) {
  return useInfiniteQuery({
    queryKey: notificationKeys.list(params),
    queryFn: ({ signal, pageParam }) => notificationApi.list(params, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    // Typing in a search box changes the key; keep the old rows on screen until the new ones arrive.
    placeholderData: keepPreviousData,
  });
}

export function useNotification(notificationCode: string) {
  return useQuery({
    queryKey: notificationKeys.detail(notificationCode),
    queryFn: ({ signal }) => notificationApi.detail(notificationCode, signal),
  });
}

/** The REST view of one notice (with `version`), for the edit form. */
export function useNotificationView(notificationCode: string) {
  return useQuery({
    queryKey: notificationKeys.view(notificationCode),
    queryFn: ({ signal }) => notificationApi.view(notificationCode, signal),
    // The form edits a snapshot; a background refetch must not replace what the manager is typing.
    staleTime: Infinity,
    gcTime: 0,
  });
}

/** Every write changes what the lists and details show, so all of them are refetched. */
function useInvalidateNotifications() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });
}

export function useCreateNotification() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: (content: NotificationContent) => notificationApi.create(content),
    onSettled: invalidate,
  });
}

export function useUpdateNotification() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: ({
      notificationCode,
      version,
      content,
    }: {
      notificationCode: string;
      version: number;
      content: NotificationContent;
    }) => notificationApi.update(notificationCode, version, content),
    onSettled: invalidate,
  });
}

/**
 * Publishing is retried by people, so it carries an `Idempotency-Key`: a double click or a retry after a
 * lost answer is replayed by the server instead of publishing twice. `scope` names one attempt
 * (`${code}:publish`, or one compose session).
 */
export function usePublishNotification(scope: string) {
  const invalidate = useInvalidateNotifications();
  const attempt = useAttemptKey(scope, "notification");
  return useMutation({
    mutationFn: (notificationCode: string) => notificationApi.publish(notificationCode, attempt.current()),
    onSuccess: () => attempt.settle(true),
    onError: (error) => attempt.settle(!isOutcomeUnknown(error)),
    onSettled: invalidate,
  });
}

export function useArchiveNotification() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: (notificationCode: string) => notificationApi.archive(notificationCode),
    onSettled: invalidate,
  });
}
