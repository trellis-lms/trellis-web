"use client";

import { useSyncExternalStore } from "react";

/** Below Tailwind's `sm` breakpoint (40rem = 640px): a phone, where chrome rows span the width. */
const NARROW_QUERY = "(max-width: 639px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(NARROW_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const read = () => window.matchMedia(NARROW_QUERY).matches;
const readOnServer = () => false;

export function useIsNarrowScreen(): boolean {
  return useSyncExternalStore(subscribe, read, readOnServer);
}
