"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { captionSourcesApi } from "./captionSources.api";
import { CAPTION_REFRESH_MS } from "./captionSources.constants";
import type {
  CaptionKeySave,
  CaptionPolicySave,
  CaptionSourcesModel,
  CaptionUsagePeriod,
} from "./captionSources.types";
import { captionConflictCurrent } from "./captionSources.utils";

export const captionSourcesKeys = {
  all: ["caption-sources"] as const,
  sources: () => [...captionSourcesKeys.all, "sources"] as const,
  history: () => [...captionSourcesKeys.all, "history"] as const,
  usage: (days: CaptionUsagePeriod) => [...captionSourcesKeys.all, "usage", days] as const,
};

export function useCaptionSources() {
  return useQuery({
    queryKey: captionSourcesKeys.sources(),
    queryFn: ({ signal }) => captionSourcesApi.sources(signal),
    refetchInterval: CAPTION_REFRESH_MS,
  });
}

export function useCaptionHistory() {
  return useInfiniteQuery({
    queryKey: captionSourcesKeys.history(),
    queryFn: ({ signal, pageParam }) => captionSourcesApi.history(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function useCaptionUsage(days: CaptionUsagePeriod) {
  return useQuery({
    queryKey: captionSourcesKeys.usage(days),
    queryFn: ({ signal }) => captionSourcesApi.usage(days, signal),
    placeholderData: keepPreviousData,
    refetchInterval: CAPTION_REFRESH_MS,
  });
}

/** A save answers with the whole page state, so it is shown without reading it again. */
function useApplySaved() {
  const queryClient = useQueryClient();
  return (model: CaptionSourcesModel) => {
    queryClient.setQueryData(captionSourcesKeys.sources(), model);
    void queryClient.invalidateQueries({ queryKey: captionSourcesKeys.history() });
  };
}

export function useSaveCaptionPolicy() {
  const queryClient = useQueryClient();
  const apply = useApplySaved();
  return useMutation({
    mutationFn: (command: CaptionPolicySave) => captionSourcesApi.savePolicy(command),
    onSuccess: apply,
    // A conflict carries what the other admin saved, so the form can offer to load it.
    onError: (cause) => {
      const current = captionConflictCurrent(cause);
      if (current) queryClient.setQueryData(captionSourcesKeys.sources(), current);
      else return queryClient.invalidateQueries({ queryKey: captionSourcesKeys.sources() });
    },
  });
}

export function useSaveCaptionKey() {
  const apply = useApplySaved();
  return useMutation({
    mutationFn: ({ provider, key }: CaptionKeySave) =>
      key === null ? captionSourcesApi.removeKey(provider) : captionSourcesApi.saveKey(provider, key),
    onSuccess: apply,
  });
}
