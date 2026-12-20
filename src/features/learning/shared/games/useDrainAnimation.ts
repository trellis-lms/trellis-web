import { useEffect, type RefObject } from "react";

/**
 * Drains an element from its current share to empty, linearly, until `endAt`. The browser runs it
 * on the compositor, so the bar moves every frame instead of jumping with each React tick, and a
 * changed deadline (a time penalty) restarts it from wherever it is.
 */
export function useDrainAnimation<T extends Element>(
  ref: RefObject<T | null>,
  {
    endAt,
    totalMs,
    isRunning,
    frame,
  }: {
    endAt: number;
    totalMs: number;
    isRunning: boolean;
    /** The keyframe for a given share left, from 1 (full) to 0 (empty). */
    frame: (share: number) => Keyframe;
  },
) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const left = Math.max(0, endAt - Date.now());
    const share = totalMs > 0 ? Math.min(1, left / totalMs) : 0;
    const animation = element.animate(isRunning ? [frame(share), frame(0)] : [frame(0), frame(0)], {
      duration: isRunning ? left : 0,
      easing: "linear",
      fill: "forwards",
    });
    return () => animation.cancel();
    // `frame` is a pure mapping recreated each render; the deadline is what restarts the drain.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, endAt, totalMs, isRunning]);
}
