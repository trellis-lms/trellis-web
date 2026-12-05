import { SESSION_OPERATOR } from "./assessmentSession.constants";
import { withActivity } from "../learners/learnerManagement.preview";
import type { AssessmentSession, SessionCommand } from "./assessmentSession.types";
import type { InstructorActor, InstructorModel, InstructorResult } from "../model/instructor.types";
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
      at: actor.now,
      actor: actor.displayName ?? SESSION_OPERATOR,
      resourceId: session.id,
      target: session.settings.name,
      reason: command.reason.trim(),
      outcome: "success",
    }),
  };
}
