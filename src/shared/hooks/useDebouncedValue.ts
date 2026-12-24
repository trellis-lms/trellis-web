"use client";

import { useEffect, useState } from "react";
import { DEFAULT_DEBOUNCE_MS } from "@/shared/hooks/useDebouncedCallback";

/** The value once it has stopped changing for `delayMs`, for a request that follows typed text. */
export function useDebouncedValue<T>(value: T, delayMs: number = DEFAULT_DEBOUNCE_MS): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}
