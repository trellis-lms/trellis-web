"use client";

import { useRef } from "react";

/** The attribute a pressable word carries, so the focus can be handed back to it. */
export const WORD_TOKEN_ATTRIBUTE = "data-token";

/**
 * Opening the popup moves its word into the anchor, so the browser cannot return the focus itself.
 * Call the returned function with the word's token index as its popup closes; focus that went
 * elsewhere stays there.
 */
export function useFocusBackToWord<Line extends HTMLElement>() {
  const line = useRef<Line>(null);
  const focusBack = (token: number) => {
    requestAnimationFrame(() => {
      if (document.activeElement !== document.body) return;
      line.current?.querySelector<HTMLElement>(`[${WORD_TOKEN_ATTRIBUTE}="${token}"]`)?.focus();
    });
  };
  return { line, focusBack };
}
