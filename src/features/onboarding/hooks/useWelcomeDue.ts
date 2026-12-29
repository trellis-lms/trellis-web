"use client";

import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { GUIDE_KEYS, GUIDE_ROLES, GUIDE_STATES, type GuideRole } from "@/entities/guides/guides.constants";
import { useGuide } from "@/entities/guides/guides.queries";
import { isOnboardingReleased, openTourChain } from "../shared/onboarding.role";

/**
 * The welcome of the area of `role` and whether it is due: not closed yet, for someone who holds the
 * role. A null role is a page outside both areas, where none is shown.
 */
export function useWelcomeDue(role: GuideRole | null) {
  const { can } = useCan();
  const welcome = useGuide(role ?? GUIDE_ROLES.STUDENT, GUIDE_KEYS.WELCOME);
  const { closed } = useAreaSwitches();
  const holds = role !== GUIDE_ROLES.TEACHER || can(PERMISSIONS.TEACH);
  const isDue =
    role !== null &&
    holds &&
    welcome.isReady &&
    welcome.state !== GUIDE_STATES.OFF &&
    isOnboardingReleased(role) &&
    openTourChain(role, closed).length > 0;
  return { isDue, welcome };
}
