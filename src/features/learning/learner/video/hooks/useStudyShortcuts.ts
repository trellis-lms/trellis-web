"use client";

import { useEffect } from "react";

const SHORTCUT_IGNORED_TAGS = ["INPUT", "TEXTAREA", "SELECT"];
const ARROW_KEY_WIDGETS = '[role="tab"], [role="slider"], [role="radio"]';
const SHORTCUT = { TOGGLE: " ", PREVIOUS: "ArrowLeft", NEXT: "ArrowRight", LOOP: "r" } as const;

type Input = {
  isEnabled: boolean;
  onToggle: () => void;
  onMove: (delta: number) => void;
  onToggleLoop: () => void;
};

/** Play, move by a sentence and loop from the keyboard. */
export function useStudyShortcuts({ isEnabled, onToggle, onMove, onToggleLoop }: Input): void {
  // Keyboard shortcuts listen on the document, an external system; fields keep their own keys.
  useEffect(() => {
    if (!isEnabled) return undefined;
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (
        target instanceof HTMLElement &&
        (SHORTCUT_IGNORED_TAGS.includes(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (target instanceof HTMLButtonElement && event.key === SHORTCUT.TOGGLE) return;
      // Tabs and sliders own the arrow keys.
      if (target instanceof HTMLElement && target.closest(ARROW_KEY_WIDGETS)) return;
      if (event.key === SHORTCUT.TOGGLE) onToggle();
      else if (event.key === SHORTCUT.PREVIOUS) onMove(-1);
      else if (event.key === SHORTCUT.NEXT) onMove(1);
      else if (event.key.toLowerCase() === SHORTCUT.LOOP) onToggleLoop();
      else return;
      event.preventDefault();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  });
}
