import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import type { TourData } from "../hooks/useTourData";
import {
  TOUR_STEP_IDS as STEP,
  TOUR_TARGETS as TARGET,
  type TourStepId,
} from "../shared/onboarding.constants";

type TourStepDef = {
  targetId: string;
  /** The page the step happens on; null when there is nothing to show it with. */
  href: (data: TourData) => string | null;
};

const inviteHref = ({ classId }: TourData) => (classId ? STUDIO_ROUTES.studioCohort(classId) : null);
const assignHref = ({ examId }: TourData) => (examId ? STUDIO_ROUTES.studioExam(examId) : null);
const gradeHref = ({ roundId }: TourData) =>
  roundId ? STUDIO_ROUTES.studioSession(roundId, SESSION_PANELS.RESULTS) : null;

export const TOUR_STEPS: Record<TourStepId, TourStepDef> = {
  [STEP.CLASS]: { targetId: TARGET.CLASS, href: () => STUDIO_ROUTES.studioCohorts },
  [STEP.INVITE]: { targetId: TARGET.INVITE, href: inviteHref },
  [STEP.EXAM]: { targetId: TARGET.EXAM, href: () => STUDIO_ROUTES.studioAssessments },
  [STEP.ASSIGN]: { targetId: TARGET.ASSIGN, href: assignHref },
  [STEP.GRADE]: { targetId: TARGET.GRADE, href: gradeHref },
  [STEP.JOIN]: { targetId: TARGET.JOIN, href: () => LEARNING_ROUTES.myClasses },
  [STEP.TAKE]: { targetId: TARGET.TAKE, href: () => LEARNING_ROUTES.assignments },
  [STEP.RESULT]: { targetId: TARGET.RESULT, href: () => LEARNING_ROUTES.results },
  [STEP.WORDS]: { targetId: TARGET.WORDS, href: () => LEARNING_ROUTES.review },
};
