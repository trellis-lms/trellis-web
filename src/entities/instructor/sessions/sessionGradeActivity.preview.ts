import { SESSION_ACTIONS } from "./assessmentSession.constants";
import { withActivity } from "../learners/learnerManagement.preview";
import { participantAttempt } from "./assessmentSession.selectors";
import type { InstructorModel, InstructorPersona } from "../model/instructor.types";
/** Grade ownership stays in grading; session audit points to the deliveries affected by that revision. */
export function recordSessionGradeActivity(
  before: InstructorModel,
  after: InstructorModel,
  actor: InstructorPersona,
): InstructorModel {
  let next = after;
  for (const grade of after.gradingSubmissions.filter(
    (s) => s.grades.length > (before.gradingSubmissions.find((old) => old.id === s.id)?.grades.length ?? 0),
  )) {
    for (const session of after.assessmentSessions.filter((s) =>
      s.participants.some((p) =>
        participantAttempt(after, s, p)?.answers.some(
          (a) => a.manualSubmissionId === (grade.revisionInfo?.rootId ?? grade.id),
        ),
      ),
    )) {
      next = withActivity(next, {
        courseSlug: session.courseSlug,
        action: SESSION_ACTIONS.GRADE,
        actor: grade.grades.at(-1)?.actor ?? actor,
        resourceId: session.id,
        target: session.settings.name,
        reason: grade.grades.at(-1)?.reason ?? "",
        outcome: "success",
      });
    }
  }
  return next;
}
