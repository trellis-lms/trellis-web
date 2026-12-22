"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import type { ReviewCard } from "@/entities/learning/review/review.types";
import { REVIEW_SESSION_PATH } from "@/shared/constants/youtube.constants";
import { speak, stopSpeaking } from "@/shared/lib/speech";
import { useYouTubePlayer } from "../../video/hooks/useYouTubePlayer";

/** A player that has not answered by now is taken as blocked, and the browser's voice reads instead. */
const PLAYER_TIMEOUT_MS = 8_000;
const NAVIGATION_ENTRY = "navigation";
const PLAY_ONCE = 1;

const subscribe = () => () => {};

/** A page reached by client-side navigation keeps the first document's policy, which blocks the player. */
function documentAllowsPlayer(): boolean {
  const entry = performance.getEntriesByType(NAVIGATION_ENTRY)[0];
  return entry !== undefined && new URL(entry.name).pathname.endsWith(REVIEW_SESSION_PATH);
}

/** Plays the sentence of a card: its own moment of the video, else the browser's voice. */
export function useSentenceAudio(card: ReviewCard) {
  const t = useTranslations("videoStudy");
  const isAllowed = useSyncExternalStore(subscribe, documentAllowsPlayer, () => false);
  const [hasTimedOut, setTimedOut] = useState(false);
  const source = isAllowed && card.sentence?.isSpokenInVideo ? card.sentence : null;
  const homeRange = source ? { startMs: source.startMs, endMs: source.endMs, plays: PLAY_ONCE } : undefined;
  const { containerRef, state, controls } = useYouTubePlayer(source?.videoId, t("player.label"), {
    hidesCaptions: true,
    homeRange,
  });
  const usesVideo = source !== null && !state.error && !hasTimedOut;
  const isWaiting = usesVideo && !state.isReady;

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
    isWaiting,
    play: () => {
      if (usesVideo && homeRange) controls.playRange(homeRange);
      else speak(card.surface, card.language);
    },
  };
}
