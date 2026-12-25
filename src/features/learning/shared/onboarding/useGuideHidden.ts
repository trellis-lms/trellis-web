"use client";
import { useState } from "react";
import { startGuideKey, type StartGuideRole } from "@/entities/instructor/model/startGuide.preview";

const STORAGE_PREFIX = "trellis.startGuideHidden.";

function readHidden(key: string): boolean {
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

/**
 * "Hide guide" against the real backend, which keeps no such flag: remembered in this browser, per
 * person and role.
 */
export function useGuideHidden(role: StartGuideRole, userId: string) {
  const key = `${STORAGE_PREFIX}${startGuideKey(role, userId)}`;
  // The homes render these only in the browser, once the signed-in user is known.
  const [isHidden, setHidden] = useState(() => readHidden(key));
  function hide() {
    setHidden(true);
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // A browser that refuses storage shows the guide again next time.
    }
  }
  return { isHidden, hide };
}
