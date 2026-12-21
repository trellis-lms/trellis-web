"use client";

import { useSyncExternalStore } from "react";
import { TOAST_INSET_BELOW_TOP_BAR_PX } from "@/shared/constants/toast";
import { useIsNarrowScreen } from "./useIsNarrowScreen";

const BELOW_TOP_BAR = { top: TOAST_INSET_BELOW_TOP_BAR_PX };

function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

const readIsBarInView = () => window.scrollY < TOAST_INSET_BELOW_TOP_BAR_PX;
const readOnServer = () => true;

/**
 * Keeps a phone's toast off the shell's top bar. The bar scrolls away with the page, so from then
 * on the toast sits at the screen's top edge instead of floating over the content.
 */
export function useToastInset(): { top: number } | undefined {
  const isNarrow = useIsNarrowScreen();
  const isBarInView = useSyncExternalStore(subscribe, readIsBarInView, readOnServer);
  return isNarrow && isBarInView ? BELOW_TOP_BAR : undefined;
}
