"use client";

import { useEffect, useRef } from "react";

/** Marks the history entry of a step that lives on the same address as the screen before it. */
const STEP_STATE_KEY = "authStep";

/**
 * Makes the browser's Back button leave a step held in component state, not the whole page. The
 * returned function does the same for a button on the screen.
 */
export function useBackStep(onBack: () => void): () => void {
  const back = useRef(onBack);
  useEffect(() => {
    back.current = onBack;
  });
  useEffect(() => {
    if (!window.history.state?.[STEP_STATE_KEY]) {
      window.history.pushState({ ...window.history.state, [STEP_STATE_KEY]: true }, "", window.location.href);
    }
    const leave = () => back.current();
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, []);
  return () => window.history.back();
}
