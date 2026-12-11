"use client";
import { useSyncExternalStore } from "react";
// The server's timezone can differ from the browser's; hydrate from a neutral snapshot.
const subscribe = () => () => undefined;
const readTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const serverTimeZone = () => null;
export function useDeviceTimeZone(): string | null {
  return useSyncExternalStore(subscribe, readTimeZone, serverTimeZone);
}
