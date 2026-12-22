"use client";

import { useState } from "react";
import { isWelcomeSeen } from "@/entities/instructor/model/startGuide.preview";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { usePathname } from "@/i18n/navigation";
import { roleOfPath } from "../shared/onboarding.role";
import { useTour } from "../shared/tour.store";

/**
 * True once the welcome or the tour has been over this page, so a page's own first-visit guide does
 * not open on top of it, or right after it.
 */
export function useHadOnboardingOverlay(): boolean {
  const preview = useOptionalInstructorPreview();
  const user = useAuthenticatedUser();
  const tour = useTour();
  const role = roleOfPath(usePathname());
  const isShowing =
    tour !== null || Boolean(preview && user && role && !isWelcomeSeen(preview.model, role, user.id));
  const [had, setHad] = useState(isShowing);
  if (isShowing && !had) setHad(true);
  return had || isShowing;
}
