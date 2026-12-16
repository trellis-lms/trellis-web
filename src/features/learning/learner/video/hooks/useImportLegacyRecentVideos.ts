"use client";

import { useEffect, useRef } from "react";
import { useImportVideoLibrary } from "@/entities/learning/videoStudy/library/videoLibrary.queries";
import { YOUTUBE_VIDEO_ID_PATTERN } from "@/shared/constants/youtube.constants";
import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { clearLegacyRecentVideos, readLegacyRecentVideos } from "../shared/legacyRecentVideos";

/** The backend accepts at most this many videos per import (the most recent ones are kept). */
const MAX_IMPORTED_VIDEOS = 50;
/** The backend's limits on a title and a channel name; longer text would fail the whole upload. */
const MAX_TITLE_LENGTH = 500;
const MAX_CHANNEL_LENGTH = 300;

/**
 * Uploads the recent videos older versions kept in this browser, once, then removes them. The
 * browser data is dropped only after the backend accepted it, so a failed upload is tried again on
 * the next visit; the backend ignores videos it already has, so a repeat is harmless.
 */
export function useImportLegacyRecentVideos(): void {
  const { mutate } = useImportVideoLibrary();
  const hasStarted = useRef(false);

  // Reads and clears localStorage, an external system, once per mount of the library.
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    const legacy = readLegacyRecentVideos();
    if (legacy.length === 0) return;
    mutate(
      {
        videos: legacy.slice(0, MAX_IMPORTED_VIDEOS).flatMap((video) => {
          const openedAt = new Date(video.openedAt);
          const isImportable =
            YOUTUBE_VIDEO_ID_PATTERN.test(video.videoId) &&
            !Number.isNaN(openedAt.getTime()) &&
            video.title.trim() !== "";
          if (!isImportable) return [];
          return [
            {
              videoId: video.videoId,
              title: video.title.slice(0, MAX_TITLE_LENGTH),
              channelName: video.channel ? video.channel.slice(0, MAX_CHANNEL_LENGTH) : undefined,
              durationSeconds: video.durationSeconds > 0 ? Math.round(video.durationSeconds) : undefined,
              language:
                video.language && video.language !== CONTENT_LANGUAGES.UNKNOWN ? video.language : undefined,
              lastOpenedAt: openedAt.toISOString(),
            },
          ];
        }),
      },
      { onSuccess: clearLegacyRecentVideos },
    );
  }, [mutate]);
}
