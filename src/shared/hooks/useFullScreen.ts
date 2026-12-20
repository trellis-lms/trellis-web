"use client";
import { useSyncExternalStore } from "react";
import { isFullScreenActive, isFullScreenSupported } from "@/shared/lib/fullScreen";

const subscribe = (onChange: () => void) => {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
};

/** Whether the browser can show the page in full screen, and whether it does now. */
export function useFullScreen() {
  const supported = useSyncExternalStore(subscribe, isFullScreenSupported, () => false);
  const active = useSyncExternalStore(subscribe, isFullScreenActive, () => false);
  return { supported, active };
}
