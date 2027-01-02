"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { seoApi } from "./seo.api";
import type { SeoSettingsUpdate } from "./seo.types";

export const seoKeys = { all: ["seo"] as const, settings: ["seo", "settings"] as const };

export function useSeoSettings() {
  return useQuery({ queryKey: seoKeys.settings, queryFn: ({ signal }) => seoApi.settings(signal) });
}

export function useUpdateSeoSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SeoSettingsUpdate) => seoApi.update(body),
    // A stale version also lands here, so the form learns what changed underneath it.
    onSettled: () => queryClient.invalidateQueries({ queryKey: seoKeys.all }),
  });
}
