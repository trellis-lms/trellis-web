"use client";
import { useSyncExternalStore } from "react";
import { APP_TIME_ZONE } from "@/shared/constants/time";
import { browserTimeZone, setRenderTimeZone } from "@/shared/lib/viewerTimeZone";

// A device's zone does not change under a running page often enough to watch for it.
const subscribeNever = () => () => undefined;
const serverZone = () => APP_TIME_ZONE;

/**
 * For the composition root only. Hydration renders with the app zone, as the server did; React then
 * renders again with the viewer's zone. The root keys its tree on the returned zone, so every time
 * on screen is formatted again in it, and the remount happens only for a viewer outside the app zone.
 */
export function useViewerTimeZoneRoot(): string {
  const zone = useSyncExternalStore(subscribeNever, browserTimeZone, serverZone);
  setRenderTimeZone(zone);
  return zone;
}
