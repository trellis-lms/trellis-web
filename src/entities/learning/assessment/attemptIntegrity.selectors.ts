import type { ReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import { sameClient } from "@/shared/lib/clientLabel";
import { INTEGRITY_KINDS, SUBMIT_KINDS } from "./assessmentRuntime.constants";

/** What a teacher should look at on a hand-in. Derived on read, never stored, so it cannot go stale. */
export type AttemptIntegrity = {
  leftCount: number;
  secondsAway: number;
  fullScreenExits: number;
  deviceChanged: boolean;
  networkChanged: boolean;
  /** Handed in by the clock or by the leave limit, not by the student. */
  autoSubmitted: boolean;
  needsReview: boolean;
};

export function attemptIntegrity(attempt: ReviewAttempt): AttemptIntegrity {
  const events = attempt.integrityEvents ?? [];
  const leftCount = events.length;
  const deviceChanged =
    attempt.clientStart !== undefined &&
    attempt.clientEnd !== undefined &&
    !sameClient(attempt.clientStart, attempt.clientEnd);
  const networkChanged = Boolean(attempt.networkStart?.ipChanged || attempt.networkEnd?.ipChanged);
  const autoSubmitted = attempt.submitKind !== undefined && attempt.submitKind !== SUBMIT_KINDS.MANUAL;
  return {
    leftCount,
    secondsAway: events.reduce((total, event) => total + event.secondsAway, 0),
    fullScreenExits: events.filter((event) => event.kind === INTEGRITY_KINDS.FULLSCREEN_EXIT).length,
    deviceChanged,
    networkChanged,
    autoSubmitted,
    needsReview: leftCount > 0 || deviceChanged || networkChanged || autoSubmitted,
  };
}
