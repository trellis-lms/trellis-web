"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  const viewport = window.visualViewport;
  viewport?.addEventListener("resize", onChange);
  viewport?.addEventListener("scroll", onChange);
  return () => {
    viewport?.removeEventListener("resize", onChange);
    viewport?.removeEventListener("scroll", onChange);
  };
}

const readHeight = () => window.visualViewport?.height;
const readOffsetTop = () => window.visualViewport?.offsetTop ?? 0;

/**
 * The part of the window the reader sees. A software keyboard shrinks and pans this one only, so
 * `vh` and `innerHeight` still count what is behind it. `height` is undefined on the server.
 */
export function useVisualViewport(): { height: number | undefined; offsetTop: number } {
  const height = useSyncExternalStore(subscribe, readHeight, () => undefined);
  const offsetTop = useSyncExternalStore(subscribe, readOffsetTop, () => 0);
  return { height, offsetTop };
}
