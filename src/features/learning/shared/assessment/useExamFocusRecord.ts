"use client";
import { useEffect, useEffectEvent } from "react";
import { INTEGRITY_KINDS } from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { IntegrityEvent, IntegrityKind } from "@/entities/learning/assessment/assessmentRuntime.types";

const MS_PER_SECOND = 1000;
/** A tab that is hidden is a stronger signal than a window that only lost focus. */
const KIND_STRENGTH: Record<IntegrityKind, number> = {
  [INTEGRITY_KINDS.WINDOW_BLUR]: 1,
  [INTEGRITY_KINDS.TAB_HIDDEN]: 2,
  [INTEGRITY_KINDS.FULLSCREEN_EXIT]: 0,
};

type OpenLeave = { kind: IntegrityKind; leftAt: number };

/**
 * Records every time the taker leaves the paper: from the first signal (tab hidden, window blurred,
 * full screen left) to the return. Signals that fire together (blur and hidden when switching tabs)
 * are one leave. It is an effect because these are events of the browser, not of React; it stops
 * with the paper, when `enabled` goes false or the component unmounts.
 */
export function useExamFocusRecord({
  enabled,
  watchFullScreen,
  onLeave,
}: {
  enabled: boolean;
  /** Leaving full screen is a leave only on a round that requires it. */
  watchFullScreen: boolean;
  onLeave: (event: IntegrityEvent) => void;
}) {
  const report = useEffectEvent(onLeave);
  useEffect(() => {
    if (!enabled) return;
    let open: OpenLeave | null = null;
    let wasFullScreen = document.fullscreenElement !== null;
    const emit = (kind: IntegrityKind, leftAt: number, returnedAt: number) =>
      report({
        id: crypto.randomUUID(),
        kind,
        leftAt: new Date(leftAt).toISOString(),
        returnedAt: new Date(returnedAt).toISOString(),
        secondsAway: Math.round((returnedAt - leftAt) / MS_PER_SECOND),
      });
    const leave = (kind: IntegrityKind) => {
      if (!open) open = { kind, leftAt: Date.now() };
      else if (KIND_STRENGTH[kind] > KIND_STRENGTH[open.kind]) open = { ...open, kind };
    };
    const back = () => {
      if (!open) return;
      // Both signals must agree before it counts as back: focus can return while the tab is still hidden.
      if (document.visibilityState === "hidden") return;
      const { kind, leftAt } = open;
      open = null;
      emit(kind, leftAt, Date.now());
    };
    const onVisibility = () =>
      document.visibilityState === "hidden" ? leave(INTEGRITY_KINDS.TAB_HIDDEN) : back();
    const onBlur = () => leave(INTEGRITY_KINDS.WINDOW_BLUR);
    const onFullScreen = () => {
      const now = Date.now();
      const left = wasFullScreen && document.fullscreenElement === null;
      wasFullScreen = document.fullscreenElement !== null;
      // Leaving full screen does not blur the window, so it is a leave of its own, over at once.
      if (watchFullScreen && left && !open) emit(INTEGRITY_KINDS.FULLSCREEN_EXIT, now, now);
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", back);
    document.addEventListener("fullscreenchange", onFullScreen);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", back);
      document.removeEventListener("fullscreenchange", onFullScreen);
    };
  }, [enabled, watchFullScreen]);
}
