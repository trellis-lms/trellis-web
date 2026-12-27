"use client";

import { useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { roleOfPath } from "../shared/onboarding.role";
import { useTour } from "../shared/tour.store";
import { useWelcomeDue } from "./useWelcomeDue";

/**
 * True once the welcome or the tour has been over this page, so a page's own first-visit guide does
 * not open on top of it, or right after it.
 */
export function useHadOnboardingOverlay(): boolean {
  const tour = useTour();
  const { isDue } = useWelcomeDue(roleOfPath(usePathname()));
  const isShowing = tour !== null || isDue;
  const [had, setHad] = useState(isShowing);
  if (isShowing && !had) setHad(true);
  return had || isShowing;
}
