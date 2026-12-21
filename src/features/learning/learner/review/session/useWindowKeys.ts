"use client";

import { useEffect } from "react";
import { useLatest } from "@/shared/hooks/useLatest";

/** One window-level key handler for a screen driven from the keyboard; always calls the latest callback. */
export function useWindowKeys(handler: (event: KeyboardEvent) => void): void {
  const latest = useLatest(handler);
  useEffect(() => {
    const listener = (event: KeyboardEvent) => latest.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [latest]);
}
