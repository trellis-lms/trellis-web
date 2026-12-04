import { withActivity } from "./learnerManagement.preview";
import type { AssessmentSession, SessionCommand } from "./assessmentSession.types";
import type { InstructorActor, InstructorModel, InstructorResult } from "./instructor.types";
export function sessionActivity(
  model: InstructorModel,
  session: AssessmentSession,
  command: SessionCommand,
  actor: InstructorActor,
): InstructorResult {
  const next = { ...session, revision: session.revision + 1 };
  const updated = {
    ...model,
    assessmentSessions: model.assessmentSessions.map((s) => (s.id === next.id ? next : s)),
  };
  return {
    ok: true,
    model: withActivity(updated, {
      courseSlug: session.courseSlug,
      action: command.kind,
      actor: actor.persona,
      target: session.id,
      reason: command.reason.trim(),
      outcome: "success",
    }),
  };
}
