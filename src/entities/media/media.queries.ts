"use client";

import { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { mediaApi } from "./media.api";
import { MEDIA_URL_MARGIN_MS } from "./media.constants";
import type { MediaUrl } from "./media.types";

export const mediaKeys = {
  all: ["media"] as const,
  url: (id: string) => [...mediaKeys.all, "url", id] as const,
};

/** Who hands out the links to saved pictures. */
export type MediaLinks = (id: string, signal?: AbortSignal) => Promise<MediaUrl>;

const MediaLinksContext = createContext<MediaLinks>(mediaApi.url);
/** The signed-in viewer's own links, unless a page says otherwise (a guest's paper). */
export const MediaLinksProvider = MediaLinksContext.Provider;

/**
 * A short-lived link to a saved picture. It stays fresh until shortly before it expires; a picture
 * that fails to load asks for a new one with `refetch`.
 */
export function useMediaUrl(id: string, enabled: boolean) {
  const linkOf = useContext(MediaLinksContext);
  return useQuery({
    queryKey: mediaKeys.url(id),
    queryFn: ({ signal }) => linkOf(id, signal),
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
