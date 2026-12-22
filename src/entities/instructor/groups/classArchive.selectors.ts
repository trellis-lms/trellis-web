import type { InstructorModel } from "../model/instructor.types";
import { SESSION_AUDIENCES, SESSION_STATES } from "../sessions/assessmentSession.constants";
import { VIDEO_PROGRESS_STATES } from "../videoLessons/videoLessons.constants";
import {
  assignedLesson,
  assignmentRoster,
  assignmentsForCohort,
} from "../videoLessons/videoLessons.selectors";

const UNFINISHED_ROUND_STATES: ReadonlySet<string> = new Set([SESSION_STATES.OPEN, SESSION_STATES.SCHEDULED]);

/**
 * What still asks something of a class, and so keeps it from being archived. A video lesson cannot be
 * closed by hand: it stays open until its due date, or until every student of the class finished it.
 */
export function classArchiveBlockers(model: InstructorModel, cohortId: string, now: string) {
  const rounds = model.assessmentSessions.filter(
    (session) =>
      UNFINISHED_ROUND_STATES.has(session.state) &&
      (session.participants.some((p) => p.cohortId === cohortId) ||
        (session.settings.audience === SESSION_AUDIENCES.COHORTS &&
          session.settings.audienceIds.includes(cohortId))),
  );
  const videos = assignmentsForCohort(model, cohortId).flatMap((assignment) => {
    const lesson = assignedLesson(model, assignment);
    if (!lesson || Date.parse(assignment.dueAt) <= Date.parse(now)) return [];
    const isWaiting = assignmentRoster(model, assignment, lesson, now).some(
      (row) => row.cohort.id === cohortId && row.state !== VIDEO_PROGRESS_STATES.COMPLETED,
    );
    return isWaiting ? [{ assignment, lesson }] : [];
  });
  return { rounds, videos, isBlocked: rounds.length + videos.length > 0 };
}
