import type { NavContext } from "@/shared/navigation/appAreas.utils";
import { guideRole, isOnboardingReleased } from "./onboarding.role";
import { startTour } from "./tour.store";

/** The account menu's "Guide": loaded on the click, so the menu carries none of the tour. */
export function openRoleTour(pathname: string, context: NavContext): void {
  const role = guideRole(pathname, context);
  if (role && isOnboardingReleased(role)) startTour(role);
}
