"use client";

import { useState, useSyncExternalStore } from "react";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { PHONE_QUERY } from "../shared/phone";

const STORAGE_KEY = "trellis.video.translationOff";
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Storage can be refused (private mode); the choice then lasts for this page only. */
let remembered: boolean | undefined;

function isTurnedOff(): boolean {
  if (remembered !== undefined) return remembered;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

function remember(isOff: boolean) {
  remembered = isOff;
  try {
    if (isOff) window.localStorage.setItem(STORAGE_KEY, "1");
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Kept in memory above.
  }
  listeners.forEach((listener) => listener());
}

/**
 * Whether the study screen shows translated lines. Phones have a button for it, remembered across
 * videos; a computer always shows them. A video opened because a language was asked for and is
 * missing shows them until the learner says otherwise.
 */
export function useTranslationVisibility(isAskedFor: boolean) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const isOff = useSyncExternalStore(subscribe, isTurnedOff, () => false);
  const [hasChosen, setChosen] = useState(false);
  return {
    isPhone,
    isShown: !isPhone || (isAskedFor && !hasChosen) || !isOff,
    setShown: (value: boolean) => {
      setChosen(true);
      remember(!value);
    },
  };
}
