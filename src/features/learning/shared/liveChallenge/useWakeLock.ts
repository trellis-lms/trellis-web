"use client";
import { useEffect } from "react";

const SCREEN = "screen";

/** Keeps the screen on while a game runs; the browser drops the lock with the tab, so it is taken again. */
export function useWakeLock(isWanted: boolean) {
  useEffect(() => {
    if (!isWanted || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null,
      isLive = true;
    const take = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request(SCREEN);
        if (isLive) lock = next;
        else void next.release();
      } catch {
        // Refused on low battery: the game plays on, the screen may dim.
      }
    };
    void take();
    document.addEventListener("visibilitychange", take);
    return () => {
      isLive = false;
      document.removeEventListener("visibilitychange", take);
      void lock?.release();
    };
  }, [isWanted]);
}
