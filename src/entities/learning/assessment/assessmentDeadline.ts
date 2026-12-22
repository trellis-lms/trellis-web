import type { ReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import { ATTEMPT_STATES, TIME_UP_GRACE_MS } from "./assessmentRuntime.constants";

/**
 * Whether an open paper is past its deadline and the grace period. Kept on its own so the pages
 * that only ask the question do not load the grading code.
 */
export function isPastDeadline(attempt: ReviewAttempt, nowFor: (attemptId: string) => string): boolean {
  return (
    attempt.state === ATTEMPT_STATES.ACTIVE &&
    Boolean(attempt.expiresAt) &&
    Date.parse(nowFor(attempt.id)) > Date.parse(attempt.expiresAt ?? "") + TIME_UP_GRACE_MS
  );
}
