import { GUIDE_ROLES, type GuideRole } from "@/entities/guides/guides.constants";
import { TOUR_CHAINS, TOUR_STEP_IDS as STEP, type TourStepId } from "./onboarding.constants";
import { AREA_SWITCHES, type AreaSwitch } from "@/shared/lib/featureFlags";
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

const AREA_ROLES: Partial<Record<AreaId, GuideRole>> = {
  [AREA_IDS.INSTRUCTOR]: GUIDE_ROLES.TEACHER,
  [AREA_IDS.LEARNER]: GUIDE_ROLES.STUDENT,
};

/** The order in which a page outside both areas picks one: teaching first. */
const GUIDED_AREAS: readonly AreaId[] = [AREA_IDS.INSTRUCTOR, AREA_IDS.LEARNER];

/**
 * Whose area the page belongs to, or null outside teaching and learning. Shared pages (account,
 * notifications) are listed under an area with no release gate of their own, so they count as outside.
 */
export function roleOfPath(pathname: string): GuideRole | null {
  const area = areaOfPath(pathname);
  const isOwnScreen = area?.routes.some(
    (rule) => rule.feature !== null && isPathInside(pathname, rule.prefix),
  );
  return (area && isOwnScreen && AREA_ROLES[area.id]) || null;
}

/** The tour "Guide" runs: this page's area, else the first one the account can enter. */
export function guideRole(pathname: string, context: NavContext): GuideRole | null {
  const enterable = enterableAreas(context).map((area) => area.id);
  const fallback = GUIDED_AREAS.find((id) => enterable.includes(id));
  return roleOfPath(pathname) ?? (fallback && AREA_ROLES[fallback]) ?? null;
}

/** The switched areas each step needs: without any one of them the step cannot be done. */
const STEP_AREAS: Record<TourStepId, readonly AreaSwitch[]> = {
  [STEP.CLASS]: [AREA_SWITCHES.CLASSES],
  [STEP.INVITE]: [AREA_SWITCHES.CLASSES],
  [STEP.EXAM]: [AREA_SWITCHES.EXAMS],
  [STEP.ASSIGN]: [AREA_SWITCHES.CLASSES, AREA_SWITCHES.EXAMS],
  [STEP.GRADE]: [AREA_SWITCHES.EXAMS],
  [STEP.JOIN]: [AREA_SWITCHES.CLASSES],
  // The to-do list stays open with exams off, but the step is about taking an exam.
  [STEP.TAKE]: [AREA_SWITCHES.EXAMS],
  [STEP.RESULT]: [AREA_SWITCHES.EXAMS],
  [STEP.WORDS]: [AREA_SWITCHES.MY_LEARNING, AREA_SWITCHES.VIDEO],
};

/** The role's chain without the steps of switched-off areas. */
export function openTourChain(role: GuideRole, closed: ReadonlySet<AreaSwitch>): readonly TourStepId[] {
  const chain: readonly TourStepId[] = TOUR_CHAINS[role];
  return chain.filter((id) => !STEP_AREAS[id].some((area) => closed.has(area)));
}

/** No introduction to screens that are not released. */
export function isOnboardingReleased(role: GuideRole): boolean {
  return isReleaseRouteAvailable(
    role === GUIDE_ROLES.TEACHER ? STUDIO_ROUTES.studioCohorts : LEARNING_ROUTES.myClasses,
  );
}
