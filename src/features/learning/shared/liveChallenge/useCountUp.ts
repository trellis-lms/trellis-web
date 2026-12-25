"use client";
import { useEffect, useRef, useState } from "react";

const COUNT_MS = 800;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** The number on its way to `target`, frame by frame; at once for a reader who asked for less motion. */
export function useCountUp(target: number): number {
  const [shown, setShown] = useState(target);
  const last = useRef(target);
  // The animation frame is the browser's clock, outside React.
  useEffect(() => {
    const from = last.current;
    if (from === target) return;
    const duration = window.matchMedia(REDUCED_MOTION).matches ? 0 : COUNT_MS;
    const startedAt = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const share = duration ? Math.min(1, Math.max(0, (now - startedAt) / duration)) : 1;
      last.current = Math.round(from + (target - from) * share);
      setShown(last.current);
      if (share < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}
