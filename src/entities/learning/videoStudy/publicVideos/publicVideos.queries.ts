"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PUBLIC_VIDEO_PAGE_SIZE } from "./publicVideos.constants";
import { publicVideosApi, type PublicVideoParams, type VisibilityBody } from "./publicVideos.api";

export const publicVideoKeys = {
  all: ["publicVideos"] as const,
  list: (params: PublicVideoParams) => [...publicVideoKeys.all, "list", params] as const,
  hidden: (page: number) => [...publicVideoKeys.all, "hidden", page] as const,
};

/** One numbered page; the previous one stays on screen while the next is read. */
export function usePublicVideos(params: PublicVideoParams) {
  const query = { size: PUBLIC_VIDEO_PAGE_SIZE, ...params };
  return useQuery({
    queryKey: publicVideoKeys.list(query),
    queryFn: ({ signal }) => publicVideosApi.list(query, signal),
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
