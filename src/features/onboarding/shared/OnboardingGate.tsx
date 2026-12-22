"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { isWelcomeSeen } from "@/entities/instructor/model/startGuide.preview";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { usePathname } from "@/i18n/navigation";
import { isOnboardingReleased, roleOfPath } from "./onboarding.role";
import { claimTour, useTour } from "./tour.store";

// Every signed-in route carries this gate, so what it shows loads only when it is about to show.
const WelcomeDialog = dynamic(() => import("../welcome/WelcomeDialog").then((mod) => mod.WelcomeDialog), {
  ssr: false,
});
const OnboardingTour = dynamic(() => import("../tours/OnboardingTour").then((mod) => mod.OnboardingTour), {
  ssr: false,
});

/** Shows the running tour, or the welcome to someone entering an area for the first time. */
export function OnboardingGate() {
  const preview = useOptionalInstructorPreview();
  const user = useAuthenticatedUser();
  const tour = useTour();
  const pathname = usePathname();
  const userId = user?.id;
  const role = tour?.role ?? roleOfPath(pathname);
  const isUnseen = Boolean(preview && userId && role && !isWelcomeSeen(preview.model, role, userId));

  useEffect(() => {
    if (userId) claimTour(userId);
  }, [userId]);

  // A tour opened from the menu or an empty screen introduces the area, so no welcome follows it.
  useEffect(() => {
    if (tour && isUnseen) preview?.markWelcomeSeen(tour.role);
  }, [tour, isUnseen, preview]);

  if (!preview || !user) return null;
  if (tour) return <OnboardingTour tour={tour} preview={preview} />;
  if (!role || !isUnseen || !isOnboardingReleased(role)) return null;
  return <WelcomeDialog role={role} name={user.displayName} onSeen={() => preview.markWelcomeSeen(role)} />;
}
