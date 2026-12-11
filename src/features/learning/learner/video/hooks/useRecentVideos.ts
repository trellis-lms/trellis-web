"use client";

import { useSyncExternalStore } from "react";
import {
  RECENT_VIDEOS_CHANGED_EVENT,
  RECENT_VIDEOS_STORAGE_KEY,
  readRecentVideos,
  type RecentVideoEntry,
} from "../shared/recentVideos";

const EMPTY: readonly RecentVideoEntry[] = [];
let cachedRaw: string | null | undefined;
let cachedEntries: readonly RecentVideoEntry[] = EMPTY;

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === RECENT_VIDEOS_STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(RECENT_VIDEOS_CHANGED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(RECENT_VIDEOS_CHANGED_EVENT, onChange);
  };
}

/** The same array while storage is unchanged, as useSyncExternalStore requires. */
function snapshot(): readonly RecentVideoEntry[] {
  const raw = window.localStorage.getItem(RECENT_VIDEOS_STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedEntries = readRecentVideos();
  }
  return cachedEntries;
}

/** The videos this browser opened, newest first; empty on the server. */
export function useRecentVideos(): readonly RecentVideoEntry[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}
