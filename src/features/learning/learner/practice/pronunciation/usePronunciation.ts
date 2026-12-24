"use client";

import { useSyncExternalStore } from "react";
import { READING_STYLES, type ReadingStyle } from "@/entities/learning/videoStudy/videoStudy.constants";
import { defaultReadingStyle } from "@/entities/learning/videoStudy/videoStudy.pronunciation";

/** The learner's choice is kept per language: someone who reads Chinese aloud may not want IPA. */
const STORAGE_PREFIX = "trellis.pronunciation.";
/** Pinyin or zhuyin, one choice for every Chinese video: it is how the learner reads, not the video. */
const STYLE_STORAGE_KEY = "trellis.reading-style.zh";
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

const isReadingStyle = (value: string | null): value is ReadingStyle =>
  value === READING_STYLES.PINYIN || value === READING_STYLES.ZHUYIN;

function readStyle(): ReadingStyle | null {
  try {
    const stored = window.localStorage.getItem(STYLE_STORAGE_KEY);
    return isReadingStyle(stored) ? stored : null;
  } catch {
    return null;
  }
}

/**
 * How Chinese is read: the learner's own choice, else `preferred` (a lesson's), else what the language
 * is usually taught with. Readings only help the learner, so the choice never changes what is stored
 * or marked.
 */
export function useReadingStyle(
  language: string,
  preferred?: ReadingStyle,
): [style: ReadingStyle, setStyle: (style: ReadingStyle) => void] {
  const chosen = useSyncExternalStore(subscribe, readStyle, () => null);
  function setStyle(style: ReadingStyle) {
    try {
      window.localStorage.setItem(STYLE_STORAGE_KEY, style);
    } catch {
      // Nothing to remember it with; the default stays.
    }
    for (const listener of listeners) listener();
  }
  return [chosen ?? preferred ?? defaultReadingStyle(language), setStyle];
}
