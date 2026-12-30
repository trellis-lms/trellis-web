import type { NavContext } from "@/shared/navigation/appAreas.utils";
import { guideRole, isOnboardingReleased } from "./onboarding.role";
import { openWelcome } from "./tour.store";

/**
 * The account menu's "Guide": the welcome again, with the role's film and the button into the tour.
 * Loaded on the click, so the menu carries none of it.
 */
export function openRoleTour(pathname: string, context: NavContext): void {
  const role = guideRole(pathname, context);
  if (role && isOnboardingReleased(role)) openWelcome(role);
}
