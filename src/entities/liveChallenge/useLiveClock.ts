"use client";
import { useEffect, useState } from "react";

/** Fine enough for an answer count that climbs; the timer ring itself is drawn by the browser. */
const TICK_MS = 200;

/** The moment to draw a room at; it stands still while no game is on. */
export function useLiveClock(isRunning: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, [isRunning]);
  return now;
}
