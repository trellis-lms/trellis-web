import { countedAttempt } from "./countedAttempt.selectors";
import { isFinishedLate } from "./lateness.utils";
import { ATTEMPT_STATES as S } from "./assessmentRuntime.constants";
import type { LearnerDelivery } from "./assessmentRuntime.selectors";
import {
  LEARNER_RESULT_STATUSES as RESULT,
  LEARNER_ROUND_STATUSES as STATUS,
  LEARNER_ROUND_KINDS as KIND,
  type LearnerResultStatus,
  type LearnerRoundKind,
  type LearnerRoundStatus,
} from "./learnerRounds.constants";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";

export type LearnerRound = {
  id: string;
  kind: LearnerRoundKind;
  name: string;
  /** The exam's title, or the video lesson's channel: the second line under the name. */
  examTitle: string;
  classId: string | undefined;
  className: string | undefined;
  opensAt: string;
  /** When the teacher opened it; a round with no opening time is announced at this moment. */
  publishedAt?: string;
  closesAt: string;
  dueAt: string;
  status: LearnerRoundStatus;
  /** The hand-in to read the result from, and when it was handed in, once there is one. */
  attemptId?: string;
  submittedAt?: string;
  /** Finished after the due date. */
  isLate?: boolean;
  /** A video lesson whose steps are done but whose exam closed without this student's paper. */
  isQuizMissed?: boolean;
};
export type LearnerResult = {
  attemptId: string;
  roundId: string;
  /** The released attempt whose score counts for its round. */
  isCounted: boolean;
  /** The round holds more than one hand-in, so the counted one is worth pointing out. */
  hasRetakes: boolean;
  name: string;
  examTitle: string;
  classId: string | undefined;
  className: string | undefined;
  submittedAt: string;
  isLate: boolean;
  status: LearnerResultStatus;
  score?: number;
  maximum?: number;
};

const NEVER = Number.POSITIVE_INFINITY;
const time = (iso: string | null | undefined) => (iso ? Date.parse(iso) : NaN);
/** The date a student plans around: the due date, else when the round closes, else when it opens. */
const dueKey = (round: LearnerRound) => {
  const at = time(round.dueAt || round.closesAt || round.opensAt);
  return Number.isFinite(at) ? at : NEVER;
};

function statusOf(delivery: LearnerDelivery, now: number): LearnerRoundStatus {
  if (delivery.history.some((attempt) => attempt.state === S.SUBMITTED)) return STATUS.HANDED_IN;
  const scheduled = delivery.state === SESSION_STATES.SCHEDULED;
  if (delivery.state !== SESSION_STATES.OPEN && !scheduled) return STATUS.MISSED;
  // A scheduled round with no opening time has not been given a date yet.
  if ((delivery.opensAt && now < time(delivery.opensAt)) || (scheduled && !delivery.opensAt))
    return STATUS.UPCOMING;
  if (delivery.closesAt && now >= time(delivery.closesAt)) return STATUS.MISSED;
  return delivery.history.some((attempt) => attempt.state === S.ACTIVE) ? STATUS.IN_PROGRESS : STATUS.TO_DO;
}

/** The student's hand-ins of one round, oldest first. */
export function submittedAttempts(delivery: LearnerDelivery) {
  return delivery.history.filter((attempt) => attempt.state === S.SUBMITTED);
}
/** The released attempt whose score counts for the student. */
export function countedResult(delivery: LearnerDelivery) {
  return countedAttempt(submittedAttempts(delivery), (attempt) => attempt.score);
}

/** The exams assigned to this student's classes, soonest due first. */
export function learnerRounds(deliveries: readonly LearnerDelivery[], nowIso: string): LearnerRound[] {
  const now = Date.parse(nowIso);
  return deliveries
    .filter((delivery) => delivery.state !== SESSION_STATES.CANCELLED)
    .map((delivery): LearnerRound => {
      const handIns = submittedAttempts(delivery);
      // The released score that counts leads the round; before any release, the latest hand-in.
      const submitted = countedResult(delivery) ?? handIns.at(-1);
      return {
        id: delivery.id,
        kind: KIND.EXAM,
        name: delivery.name,
        examTitle: delivery.title,
        classId: delivery.classId,
        className: delivery.className,
        opensAt: delivery.opensAt,
        publishedAt: delivery.publishedAt,
        closesAt: delivery.closesAt,
        dueAt: delivery.dueAt,
        status: statusOf(delivery, now),
        ...(submitted
          ? {
              attemptId: submitted.id,
              submittedAt: submitted.submittedAt ?? submitted.startedAt ?? "",
              isLate: isFinishedLate(submitted.submittedAt, delivery.dueAt),
            }
          : {}),
      };
    })
    .sort(byDue);
}

/** Soonest due first; a round with no date goes last. */
export function byDue(a: LearnerRound, b: LearnerRound): number {
  return dueKey(a) - dueKey(b);
}

/** Every hand-in of the student's class rounds, newest first, with the score only once it is published. */
export function learnerResults(deliveries: readonly LearnerDelivery[]): LearnerResult[] {
  return deliveries
    .flatMap((delivery) => {
      const handIns = submittedAttempts(delivery),
        counted = countedResult(delivery)?.id;
      return handIns.map((attempt): LearnerResult => {
        const released = attempt.score !== undefined;
        return {
          attemptId: attempt.id,
          isCounted: attempt.id === counted,
          hasRetakes: handIns.length > 1,
          roundId: delivery.id,
          name: delivery.name,
          examTitle: delivery.title,
          classId: delivery.classId,
          className: delivery.className,
          submittedAt: attempt.submittedAt ?? attempt.startedAt ?? "",
          isLate: isFinishedLate(attempt.submittedAt, delivery.dueAt),
          status: released ? RESULT.RELEASED : RESULT.WAITING,
          ...(released ? { score: attempt.score, maximum: attempt.maximum } : {}),
        };
      });
    })
    .sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));
}
