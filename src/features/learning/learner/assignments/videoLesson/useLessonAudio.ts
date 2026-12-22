"use client";
import { useEffect } from "react";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import type { useYouTubePlayer } from "@/features/learning/learner/video/hooks/useYouTubePlayer";
import { speak, stopSpeaking } from "@/shared/lib/speech";
import { PLAY_ONCE } from "./videoLessonWork.constants";

/** A sentence is heard from the video, or from the browser's voice when the video cannot be played. */
export function useLessonAudio(player: ReturnType<typeof useYouTubePlayer>, language: string) {
  const { state, controls } = player;
  const isVideoLost = state.error !== undefined;
  useEffect(() => stopSpeaking, []);
  return {
    isVideoLost,
    rate: state.rate,
    setRate: controls.setRate,
    play: (cue: TranscriptSegment, plays: number = PLAY_ONCE) => {
      if (isVideoLost) speak(cue.text, language, { plays, rate: state.rate });
      else controls.playRange({ startMs: cue.startMs, endMs: cue.endMs, plays });
    },
  };
}
export type LessonAudio = ReturnType<typeof useLessonAudio>;
