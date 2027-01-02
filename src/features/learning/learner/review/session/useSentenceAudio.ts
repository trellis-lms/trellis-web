"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { MISTAKE_PRACTICE_PATH, REVIEW_SESSION_PATH } from "@/shared/constants/youtube.constants";
import { speak, stopSpeaking } from "@/shared/lib/speech";
import { useYouTubePlayer } from "../../video/hooks/useYouTubePlayer";

/** A player that has not answered by now is taken as blocked, and the browser's voice reads instead. */
const PLAYER_TIMEOUT_MS = 8_000;
const NAVIGATION_ENTRY = "navigation";
const PLAY_ONCE = 1;

/** The session pages whose document carries the player's security headers. */
const PLAYER_PATHS = [REVIEW_SESSION_PATH, MISTAKE_PRACTICE_PATH];

/** One sentence to be heard: its moment in a video, and the words for the browser's voice. */
export type SpokenLine = {
  videoId: string;
  startMs: number;
  endMs: number;
  /** False when the video's sound is not this sentence. */
  isSpokenInVideo: boolean;
  text: string;
  language: string;
};

const subscribe = () => () => {};

/** A page reached by client-side navigation keeps the first document's policy, which blocks the player. */
function documentAllowsPlayer(): boolean {
  const entry = performance.getEntriesByType(NAVIGATION_ENTRY)[0];
  if (entry === undefined) return false;
  const { pathname } = new URL(entry.name);
  return PLAYER_PATHS.some((path) => pathname.endsWith(path));
}

/** Plays a sentence: its own moment of the video, else the browser's voice. Null stays silent. */
export function useSentenceAudio(line: SpokenLine | null) {
  const t = useTranslations("videoStudy");
  const isAllowed = useSyncExternalStore(subscribe, documentAllowsPlayer, () => false);
  const [hasTimedOut, setTimedOut] = useState(false);
  const source = isAllowed && line?.isSpokenInVideo ? line : null;
  const homeRange = source ? { startMs: source.startMs, endMs: source.endMs, plays: PLAY_ONCE } : undefined;
  const { containerRef, poster, state, controls } = useYouTubePlayer(source?.videoId, t("player.label"), {
    hidesCaptions: true,
    homeRange,
  });
  const usesVideo = source !== null && !state.error && !hasTimedOut;
  // Only a player the listener has asked for is waited on.
  const isWaiting = usesVideo && state.isStarted && !state.isReady;

  useEffect(() => {
    if (!isWaiting) return undefined;
    const timer = window.setTimeout(() => setTimedOut(true), PLAYER_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [isWaiting]);
  useEffect(() => stopSpeaking, []);

  return {
    containerRef,
    usesVideo,
    isReady: state.isReady,
    poster,
    play: () => {
      if (usesVideo && homeRange) controls.playRange(homeRange);
      else if (line) speak(line.text, line.language);
    },
  };
}
