"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PUBLIC_VIDEO_PAGE_SIZE,
  PUBLIC_VIDEO_ROW_SIZE,
  VIDEO_SORTING_POLL_MS,
} from "./publicVideos.constants";
import {
  publicVideosApi,
  type PublicVideoParams,
  type VideoGroupsBody,
  type VideoSortingList,
  type VisibilityBody,
} from "./publicVideos.api";

export const publicVideoKeys = {
  all: ["publicVideos"] as const,
  list: (params: PublicVideoParams) => [...publicVideoKeys.all, "list", params] as const,
  sections: (sort: PublicVideoParams["sort"]) => [...publicVideoKeys.all, "sections", sort] as const,
  hidden: (page: number) => [...publicVideoKeys.all, "hidden", page] as const,
  toReview: (page: number) => [...publicVideoKeys.all, "toReview", page] as const,
  sorting: (videoIds: string[]) => ["publicVideoSorting", videoIds] as const,
};

/** One numbered page; the previous one stays on screen while the next is read. */
export function usePublicVideos(params: PublicVideoParams, isEnabled = true) {
  const query = { size: PUBLIC_VIDEO_PAGE_SIZE, ...params };
  return useQuery({
    queryKey: publicVideoKeys.list(query),
    queryFn: ({ signal }) => publicVideosApi.list(query, signal),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  });
}

/** Every topic with its first videos, and the figures over the whole list, in one read. */
export function usePublicVideoSections(sort: PublicVideoParams["sort"]) {
  return useQuery({
    queryKey: publicVideoKeys.sections(sort),
    queryFn: ({ signal }) => publicVideosApi.sections(sort, PUBLIC_VIDEO_ROW_SIZE, signal),
    placeholderData: keepPreviousData,
  });
}

export function useHiddenVideos(page: number) {
  return useQuery({
    queryKey: publicVideoKeys.hidden(page),
    queryFn: ({ signal }) => publicVideosApi.hidden(page, PUBLIC_VIDEO_PAGE_SIZE, signal),
    placeholderData: keepPreviousData,
  });
}

export function useSetVideoVisibility() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { videoId: string; body: VisibilityBody }) =>
      publicVideosApi.setVisibility(input.videoId, input.body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: publicVideoKeys.all }),
  });
}

/** The moderator's list of guesses and videos sorting could not finish. */
export function useVideosToReview(page: number) {
  return useQuery({
    queryKey: publicVideoKeys.toReview(page),
    queryFn: ({ signal }) => publicVideosApi.toReview(page, PUBLIC_VIDEO_PAGE_SIZE, signal),
    placeholderData: keepPreviousData,
  });
}

/**
 * How sorting stands for the videos on screen. While a request is out it is read again, and an
 * answer makes the lists read their groups again.
 */
export function useVideoSorting(videoIds: string[]) {
  const queryClient = useQueryClient();
  const queryKey = publicVideoKeys.sorting(videoIds);
  return useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const before = queryClient.getQueryData<VideoSortingList>(queryKey);
      const view = await publicVideosApi.sorting(videoIds, signal);
      const running = new Set(view.items.filter((item) => item.isSorting).map((item) => item.videoId));
      if (before?.items.some((item) => item.isSorting && !running.has(item.videoId)))
        void queryClient.invalidateQueries({ queryKey: publicVideoKeys.all });
      return view;
    },
    enabled: videoIds.length > 0,
    refetchInterval: (query) =>
      query.state.data?.items.some((item) => item.isSorting) ? VIDEO_SORTING_POLL_MS : false,
  });
}

function useRefreshSorting() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: publicVideoKeys.all }),
      queryClient.invalidateQueries({ queryKey: publicVideoKeys.sorting([]).slice(0, 1) }),
    ]);
}

export function useChooseVideoGroups() {
  const refresh = useRefreshSorting();
  return useMutation({
    mutationFn: (input: { videoId: string; body: VideoGroupsBody }) =>
      publicVideosApi.chooseGroups(input.videoId, input.body),
    onSuccess: refresh,
  });
}

export function useSortVideoAgain() {
  const refresh = useRefreshSorting();
  return useMutation({ mutationFn: publicVideosApi.sortAgain, onSettled: refresh });
}
