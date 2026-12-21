"use client";

import { useSyncExternalStore } from "react";

/** The learner's choice is kept per language: someone who reads Chinese aloud may not want IPA. */
const STORAGE_PREFIX = "trellis.pronunciation.";
const SHOWN = "shown";
const SUBTAG_SEPARATOR = "-";
/** Simplified and traditional Chinese are one language to a reader, so switching script keeps the choice. */
const keyOf = (language: string) => STORAGE_PREFIX + (language.split(SUBTAG_SEPARATOR)[0] ?? language);
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readChoice(language: string): boolean {
  try {
    return window.localStorage.getItem(keyOf(language)) === SHOWN;
  } catch {
    // Blocked storage: the choice starts off on every visit.
    return false;
  }
}

/** Whether readings are shown for a language, and how to change it. */
export function usePronunciation(language: string): [isShown: boolean, setShown: (shown: boolean) => void] {
  const isShown = useSyncExternalStore(
    subscribe,
    () => readChoice(language),
    () => false,
  );
  function setShown(shown: boolean) {
    try {
      if (shown) window.localStorage.setItem(keyOf(language), SHOWN);
      else window.localStorage.removeItem(keyOf(language));
    } catch {
      // Nothing to remember it with; the switch stays where it was.
    }
    for (const listener of listeners) listener();
  }
  return [isShown, setShown];
}
