"use client";

import { useEffect, useState } from "react";

const TICK_MS = 1000;

/** Seconds left before something may be asked again, counting down to zero. */
export function useCooldown(seconds: number, startsWaiting: boolean) {
  const [remaining, setRemaining] = useState(startsWaiting ? seconds : 0);
  useEffect(() => {
    if (remaining <= 0) return;
    const timer = window.setTimeout(() => setRemaining(remaining - 1), TICK_MS);
    return () => window.clearTimeout(timer);
  }, [remaining]);
  return { remaining, restart: () => setRemaining(seconds) };
}
