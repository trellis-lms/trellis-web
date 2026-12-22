import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import type { InstructorModel, InstructorPersona } from "@/entities/instructor/model/instructor.types";
import { SESSION_PANELS, SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { sessionProgress } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import {
  TOUR_STEP_IDS as STEP,
  TOUR_TARGETS as TARGET,
  type TourStepId,
} from "../shared/onboarding.constants";

export type TourData = { model: InstructorModel; persona: InstructorPersona; userId: string };

type TourStepDef = {
  targetId: string;
  /** The page the step happens on; null when the sample has nothing to show it with. */
  href: (data: TourData) => string | null;
};

const RELEASABLE_STATES = new Set<string>([SESSION_STATES.OPEN, SESSION_STATES.CLOSED]);

/** The class to share a code from: one with a code still open, otherwise the first. */
function inviteHref({ model, persona, userId }: TourData): string | null {
  const classes = model.teachingCohorts.filter(
    (group) =>
      group.instructorId === userId && canReadTeachingCohort(persona, group) && !group.personal.archived,
  );
  const target = classes.find((group) => group.personal.invitations.length) ?? classes[0];
  return target ? STUDIO_ROUTES.studioCohort(target.id) : null;
}

const ownExams = ({ model, userId }: TourData) =>
  model.standaloneAssessments.filter((exam) => exam.ownerId === userId);

function assignHref(data: TourData): string | null {
  const exam = ownExams(data)[0];
  return exam ? STUDIO_ROUTES.studioExam(exam.id) : null;
}

/** The round with the most to do: papers to mark first, then results ready to release. */
function gradeHref(data: TourData): string | null {
  const examIds = new Set(ownExams(data).map((exam) => exam.id));
  const rounds = data.model.assessmentSessions
    .filter((session) => examIds.has(session.assessmentId) && RELEASABLE_STATES.has(session.state))
    .map((session) => ({ session, progress: sessionProgress(data.model, session) }))
    .filter(({ progress }) => progress.submitted > 0)
    .toSorted((a, b) => b.progress.pending - a.progress.pending || b.progress.ready - a.progress.ready);
  const round = rounds[0];
  return round ? STUDIO_ROUTES.studioSession(round.session.id, SESSION_PANELS.RESULTS) : null;
}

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
