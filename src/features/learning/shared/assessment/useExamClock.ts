"use client";
import { useEffect, useEffectEvent, useState } from "react";

const TICK_MS = 1000;
const MS_PER_SECOND = 1000;

/**
 * Seconds left on a timed attempt. The sample's class clock does not move, so the time left is the
 * span from that clock to `expiresAt` minus the real time this page has been open. An effect is
 * right here: a timer is an external system. A part of a second counts as a whole one, so time is never
 * called before `expiresAt`. `onTimeUp` fires once, from the tick that reaches zero.
 */
export function useExamClock({
  now,
  expiresAt,
  onTimeUp,
}: {
  now: string;
  expiresAt: string | undefined;
  onTimeUp: () => void;
}): number | null {
  const [elapsed, setElapsed] = useState(0);
  const timeUp = useEffectEvent(onTimeUp);
  const total = expiresAt ? Math.ceil((Date.parse(expiresAt) - Date.parse(now)) / MS_PER_SECOND) : null;
  useEffect(() => {
    if (total === null) return;
    const startedAt = Date.now();
    let fired = false;
    const id = setInterval(() => {
      const next = Math.floor((Date.now() - startedAt) / MS_PER_SECOND);
      setElapsed(next);
      if (!fired && total - next <= 0) {
        fired = true;
        timeUp();
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [total]);
  return total === null ? null : Math.max(0, total - elapsed);
}
