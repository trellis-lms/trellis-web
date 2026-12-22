import { SESSION_LATE_POLICIES } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { SESSION_AUDIENCES, SESSION_STATES } from "./assessmentSession.constants";
import { eligibleSessionLearners } from "./assessmentSession.selectors";
import { INSTRUCTOR_PERSONAS } from "../model/instructor.constants";
import type { InstructorModel } from "../model/instructor.types";
import type { AssessmentSession, SessionParticipant } from "./assessmentSession.types";

type SessionLearner = ReturnType<typeof eligibleSessionLearners>[number];

/** A student's seat in a round, before they have done anything. */
export function newParticipant(learner: SessionLearner): SessionParticipant {
  return {
    learnerId: learner.id,
    userId: learner.learnerUserId,
    name: learner.name,
    cohortId: learner.cohortId,
    attemptIds: [],
    restricted: false,
    invalidated: false,
    started: false,
    attemptId: null,
    alias: "",
    aliasHistory: [],
  };
}

/** Whether somebody who has not started yet could still hand a paper in. */
function takesNewPapers({ state, settings, publishedAt }: AssessmentSession, now: number): boolean {
  if (!publishedAt || (state !== SESSION_STATES.OPEN && state !== SESSION_STATES.SCHEDULED)) return false;
  const last =
    settings.dueAt && settings.lateSubmission === SESSION_LATE_POLICIES.REJECT
      ? settings.dueAt
      : settings.closesAt;
  return !last || now < Date.parse(last);
}

/**
 * Seats a new class member in the rounds the class still has to do, so exams reach them the way video
 * lessons do. A round given to chosen students stays theirs, and a draft reads the class when it opens.
 */
export function seatInOpenRounds(
  model: InstructorModel,
  cohortId: string,
  learnerId: string,
  nowIso: string,
): InstructorModel {
  const now = Date.parse(nowIso);
  return {
    ...model,
    assessmentSessions: model.assessmentSessions.map((session) => {
      const { audience, audienceIds } = session.settings;
      const isForClass =
        audience === SESSION_AUDIENCES.ALL ||
        (audience === SESSION_AUDIENCES.COHORTS && audienceIds.includes(cohortId));
      if (
        session.classId !== cohortId ||
        !isForClass ||
        !takesNewPapers(session, now) ||
        session.participants.some((item) => item.userId === learnerId)
      )
        return session;
      const learner = eligibleSessionLearners(model, session, INSTRUCTOR_PERSONAS.PERSONAL).find(
        (item) => item.learnerUserId === learnerId,
      );
      return learner
        ? { ...session, participants: [...session.participants, newParticipant(learner)] }
        : session;
    }),
  };
}
