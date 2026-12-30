"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useMe } from "@/entities/auth/auth.queries";
import { GUIDE_STATES } from "@/entities/guides/guides.constants";
import { usePathname } from "@/i18n/navigation";
import { useWelcomeDue } from "../hooks/useWelcomeDue";
import { roleOfPath } from "./onboarding.role";
import { claimTour, closeWelcome, useAskedWelcome, useTour } from "./tour.store";

// Every signed-in route carries this gate, so what it shows loads only when it is about to show.
const WelcomeDialog = dynamic(() => import("../welcome/WelcomeDialog").then((mod) => mod.WelcomeDialog), {
  ssr: false,
});
const OnboardingTour = dynamic(() => import("../tours/OnboardingTour").then((mod) => mod.OnboardingTour), {
  ssr: false,
});

/** Shows the running tour, or the welcome: asked for, or to someone new to an area. */
export function OnboardingGate() {
  const user = useMe().data;
  const tour = useTour();
  const asked = useAskedWelcome();
  const pathname = usePathname();
  const userId = user?.id;
  const role = tour?.role ?? roleOfPath(pathname);
  const { isDue, welcome } = useWelcomeDue(role);
  // A welcome switched back on by hand is left for its own moment.
  const isIntroducedByTour = tour !== null && isDue && welcome.state === GUIDE_STATES.DEFAULT;
  const { setEnabled } = welcome;

  useEffect(() => {
    if (userId) claimTour(userId);
  }, [userId]);

  // A tour opened from the menu or an empty screen introduces the area, so no welcome follows it.
  useEffect(() => {
    if (isIntroducedByTour) setEnabled(false);
  }, [isIntroducedByTour, setEnabled]);

  if (!user) return null;
  if (tour) return <OnboardingTour tour={tour} />;
  if (asked) return <WelcomeDialog role={asked} name={user.displayName} onSeen={closeWelcome} />;
  if (!role || !isDue) return null;
  return <WelcomeDialog role={role} name={user.displayName} onSeen={() => setEnabled(false)} />;
}
