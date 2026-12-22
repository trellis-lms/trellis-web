import { START_GUIDE_ROLES, type StartGuideRole } from "@/entities/instructor/model/startGuide.preview";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import {
  areaOfPath,
  enterableAreas,
  isPathInside,
  type NavContext,
} from "@/shared/navigation/appAreas.utils";

const AREA_ROLES: Partial<Record<AreaId, StartGuideRole>> = {
  [AREA_IDS.INSTRUCTOR]: START_GUIDE_ROLES.TEACHER,
  [AREA_IDS.LEARNER]: START_GUIDE_ROLES.STUDENT,
};

/** The order in which a page outside both areas picks one: teaching first. */
const GUIDED_AREAS: readonly AreaId[] = [AREA_IDS.INSTRUCTOR, AREA_IDS.LEARNER];

/**
 * Whose area the page belongs to, or null outside teaching and learning. Shared pages (account,
 * notifications) are listed under an area with no release gate of their own, so they count as outside.
 */
export function roleOfPath(pathname: string): StartGuideRole | null {
  const area = areaOfPath(pathname);
  const isOwnScreen = area?.routes.some(
    (rule) => rule.feature !== null && isPathInside(pathname, rule.prefix),
  );
  return (area && isOwnScreen && AREA_ROLES[area.id]) || null;
}

/** The tour "Guide" runs: this page's area, else the first one the account can enter. */
export function guideRole(pathname: string, context: NavContext): StartGuideRole | null {
  const enterable = enterableAreas(context).map((area) => area.id);
  const fallback = GUIDED_AREAS.find((id) => enterable.includes(id));
  return roleOfPath(pathname) ?? (fallback && AREA_ROLES[fallback]) ?? null;
}

/** No introduction to screens that are not released. */
export function isOnboardingReleased(role: StartGuideRole): boolean {
  return isReleaseRouteAvailable(
    role === START_GUIDE_ROLES.TEACHER ? STUDIO_ROUTES.studioCohorts : LEARNING_ROUTES.myClasses,
  );
}
