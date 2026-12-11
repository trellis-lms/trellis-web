import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { ReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { ATTEMPT_STATES } from "./assessmentRuntime.constants";
export function expiredAttempt(attempt: ReviewAttempt): ReviewAttempt {
  return { ...attempt, state: ATTEMPT_STATES.EXPIRED, revision: (attempt.revision ?? 0) + 1 };
}
/** Lifecycle commands settle elapsed attempts using the same injected clock as learner commands. */
export function expireDueSessionAttempts(
  model: InstructorModel,
  session: AssessmentSession,
  now: string | undefined,
): InstructorModel {
  if (!now || !Number.isFinite(Date.parse(now))) return model;
  const expired = model.assessmentAttempts.filter(
    (a) =>
      a.sessionId === session.id &&
      a.state === ATTEMPT_STATES.ACTIVE &&
      a.expiresAt &&
      Date.parse(a.expiresAt) <= Date.parse(now),
  );
  return expired.length
    ? {
        ...model,
        assessmentAttempts: model.assessmentAttempts.map((a) =>
          expired.includes(a) ? expiredAttempt(a) : a,
        ),
      }
    : model;
}
