"use client";

import { useQuery } from "@tanstack/react-query";
import { mediaApi } from "./media.api";
import { MEDIA_URL_MARGIN_MS } from "./media.constants";

export const mediaKeys = {
  all: ["media"] as const,
  url: (id: string) => [...mediaKeys.all, "url", id] as const,
};

/**
 * A short-lived link to a saved picture. It stays fresh until shortly before it expires; a picture
 * that fails to load asks for a new one with `refetch`.
 */
export function useMediaUrl(id: string, enabled: boolean) {
  return useQuery({
    queryKey: mediaKeys.url(id),
    queryFn: ({ signal }) => mediaApi.url(id, signal),
    enabled,
    staleTime: (query) => {
      const expiresAt = query.state.data?.expiresAt;
      return expiresAt ? Math.max(0, Date.parse(expiresAt) - Date.now() - MEDIA_URL_MARGIN_MS) : 0;
    },
    // A new link reloads the picture, so a loaded one keeps its link until it is shown again.
    refetchOnWindowFocus: false,
    retry: false,
  });
}
