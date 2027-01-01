"use client";

import { useSyncExternalStore } from "react";

/** How large the learner reads the caption and the transcript; each value is also its i18n key. */
export const CAPTION_SIZES = {
  SMALL: "small",
  MEDIUM: "medium",
  LARGE: "large",
} as const;
export type CaptionSize = (typeof CAPTION_SIZES)[keyof typeof CAPTION_SIZES];

/** The current caption under the video, the transcript's lines, and the translation under each. */
export const CAPTION_SIZE_CLASSES: Record<
  CaptionSize,
  {
    caption: string;
    captionTranslation: string;
    /** Added where the caption is pinned over the page, which must stay low. */
    pinnedTranslation: string;
    line: string;
    lineTranslation: string;
  }
> = {
  [CAPTION_SIZES.SMALL]: {
    caption: "text-base md:text-lg",
    captionTranslation: "text-xs md:text-sm",
    pinnedTranslation: "line-clamp-2",
    line: "text-sm leading-6",
    lineTranslation: "text-xs leading-5",
  },
  [CAPTION_SIZES.MEDIUM]: {
    caption: "text-lg md:text-xl",
    captionTranslation: "text-sm md:text-base",
    pinnedTranslation: "line-clamp-2",
    line: "text-base leading-7",
    lineTranslation: "text-sm leading-6",
  },
  [CAPTION_SIZES.LARGE]: {
    caption: "text-xl md:text-2xl",
    captionTranslation: "text-base md:text-lg",
    pinnedTranslation: "line-clamp-1",
    line: "text-lg leading-8",
    lineTranslation: "text-base leading-7",
  },
};

const STORAGE_KEY = "trellis.video.captionSize";
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Storage can be refused (private mode); the choice then lasts for this page only. */
let remembered: CaptionSize | undefined;

function readSize(): CaptionSize {
  if (remembered) return remembered;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return Object.values(CAPTION_SIZES).find((size) => size === stored) ?? CAPTION_SIZES.MEDIUM;
  } catch {
    return CAPTION_SIZES.MEDIUM;
  }
}

function setSize(size: CaptionSize) {
  try {
    window.localStorage.setItem(STORAGE_KEY, size);
    remembered = undefined;
  } catch {
    remembered = size;
  }
  listeners.forEach((listener) => listener());
}

/** The size chosen on this device, and how to change it. */
export function useCaptionSize(): [size: CaptionSize, setSize: (size: CaptionSize) => void] {
  const size = useSyncExternalStore(subscribe, readSize, () => CAPTION_SIZES.MEDIUM);
  return [size, setSize];
}
