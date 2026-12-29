"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useIsMutating,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { feedbackApi } from "./feedback.api";
import { FEEDBACK_PAGE_SIZE } from "./feedback.constants";
import type { AdminFeedback, AdminFeedbackPage, FeedbackFilters, FeedbackState } from "./feedback.types";

export const feedbackKeys = {
  all: ["feedback"] as const,
  lists: () => [...feedbackKeys.all, "list"] as const,
  list: (filters: FeedbackFilters) => [...feedbackKeys.lists(), filters] as const,
  send: () => [...feedbackKeys.all, "send"] as const,
};

export function useAdminFeedback(filters: FeedbackFilters) {
  return useInfiniteQuery({
    queryKey: feedbackKeys.list(filters),
    queryFn: ({ signal, pageParam }) => feedbackApi.list(filters, FEEDBACK_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    placeholderData: keepPreviousData,
  });
}

/** Someone else changed the item since it was read here. */
export const isStaleFeedback = (error: unknown): boolean =>
  ApiError.is(error) &&
  (error.status === HTTP_STATUS.PRECONDITION_FAILED || error.status === HTTP_STATUS.CONFLICT);

export function useChangeFeedbackState() {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: ({ item, state }: { item: AdminFeedback; state: FeedbackState }) =>
      feedbackApi.changeState(item.id, state, item.version),
    // Written into the rows on screen, so an item does not leave a filtered list under the reader's hand.
    onSuccess: (changed) => {
      queryClient.setQueriesData<InfiniteData<AdminFeedbackPage>>(
        { queryKey: feedbackKeys.lists() },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.map((item) => (item.id === changed.id ? changed : item)),
            })),
          },
      );
      return queryClient.invalidateQueries({ queryKey: feedbackKeys.lists(), refetchType: "none" });
    },
    onError: (error) =>
      isStaleFeedback(error) ? queryClient.invalidateQueries({ queryKey: feedbackKeys.lists() }) : undefined,
  });
}

/** Whether a send is on its way, whichever dialog started it. */
export const useIsSendingFeedback = () => useIsMutating({ mutationKey: feedbackKeys.send() }) > 0;
