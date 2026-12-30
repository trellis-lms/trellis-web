"use client";

import { useEffect, useRef } from "react";
import {
  POSITION_SAVE_INTERVAL_MS,
  RESUME_END_MARGIN_MS,
  RESUME_MIN_MS,
} from "@/entities/learning/videoStudy/library/videoLibrary.constants";
import type { OpenLibraryVideoBody } from "@/entities/learning/videoStudy/library/videoLibrary.api";
import {
  useLibraryVideo,
  useOpenLibraryVideo,
  useSaveVideoPosition,
} from "@/entities/learning/videoStudy/library/videoLibrary.queries";
import { useLatest } from "@/shared/hooks/useLatest";

const MS_PER_SECOND = 1000;

export type VideoLibrarySyncInput = {
  videoId: string;
  /** False for view-only mode, which leaves no trace in the library. */
  isEnabled: boolean;
  /** False while the captions are on their way: the video is not listed with a guessed language. */
  isDescribed: boolean;
  details: OpenLibraryVideoBody;
  isPlayerReady: boolean;
  isPlaying: boolean;
  positionMs: number;
  seekToMs: (positionMs: number) => void;
  /** A link asked for this moment, so the saved position is not resumed. */
  startMs: number | undefined;
};

/**
 * Keeps the learner's library in step with the player: records that the video was opened, seeks to
 * where they stopped last time, and saves the position while they watch (every
 * `POSITION_SAVE_INTERVAL_MS`, on pause, when the screen is left and when the page is hidden).
 * A position is only saved once the video has played in this visit, so opening a video and
 * leaving never overwrites the saved position with the start.
 */
export function useVideoLibrarySync({
  videoId,
  isEnabled,
  isDescribed,
  details,
  isPlayerReady,
  isPlaying,
  positionMs,
  seekToMs,
  startMs,
}: VideoLibrarySyncInput): void {
  const open = useOpenLibraryVideo();
  const { mutate: openVideo } = open;
  const { mutate: savePosition } = useSaveVideoPosition();
  const entry = useLibraryVideo(videoId);

  const { title, channelName, durationSeconds, language, transcriptId } = details;
  // Syncs the library on the backend, an external system, when the video's details are known or change.
  useEffect(() => {
    if (!isEnabled || !isDescribed) return;
    openVideo({ videoId, body: { title, channelName, durationSeconds, language, transcriptId } });
  }, [
    isEnabled,
    isDescribed,
    videoId,
    title,
    channelName,
    durationSeconds,
    language,
    transcriptId,
    openVideo,
  ]);

  const hasResumed = useRef(false);
  const hasPlayed = useRef(false);
  const lastSavedMs = useRef<number | undefined>(undefined);
  const isResumeKnown = !entry.isPending;
  const savedMs = entry.data?.resumePositionMs ?? 0;
  // While the captions are on their way only the saved entry knows how long the video is.
  const knownSeconds = durationSeconds ?? entry.data?.durationSeconds ?? undefined;
  const durationMs = knownSeconds === undefined ? undefined : knownSeconds * MS_PER_SECOND;
  // Seeks the player, an external system, once, as soon as it is ready and the saved position is known.
  useEffect(() => {
    if (!isEnabled || hasResumed.current || !isPlayerReady || !isResumeKnown) return;
    hasResumed.current = true;
    lastSavedMs.current = savedMs;
    if (startMs !== undefined) {
      seekToMs(startMs);
      return;
    }
    const isFinished = durationMs !== undefined && savedMs >= durationMs - RESUME_END_MARGIN_MS;
    if (savedMs >= RESUME_MIN_MS && !isFinished) seekToMs(savedMs);
  }, [isEnabled, isPlayerReady, isResumeKnown, savedMs, durationMs, seekToMs, startMs]);

  const isOpened = open.isSuccess;
  function flush(keepalive: boolean): void {
    const rounded = Math.round(positionMs);
    if (!hasPlayed.current || !hasResumed.current || !isOpened || rounded === lastSavedMs.current) return;
    lastSavedMs.current = rounded;
    savePosition({ videoId, positionMs: rounded, keepalive });
  }
  // Timers and page events outlive a render, so they call whichever `flush` is the latest.
  const flushRef = useLatest(flush);

  // A timer and the cleanup (pause, leaving the screen) drive a request: external systems.
  useEffect(() => {
    if (!isEnabled || !isPlaying) return undefined;
    hasPlayed.current = true;
    const timer = window.setInterval(() => flushRef.current(false), POSITION_SAVE_INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
      // The latest flush on purpose: a pause or leaving the screen saves the position reached by then.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      flushRef.current(false);
    };
  }, [isEnabled, isPlaying, flushRef]);

  // The last save of a visit must not wait for the page to come back: `keepalive` lets it finish.
  useEffect(() => {
    if (!isEnabled) return undefined;
    const onPageHide = () => flushRef.current(true);
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushRef.current(true);
    };
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isEnabled, flushRef]);
}
