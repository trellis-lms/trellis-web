import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "./assessmentDefinition.constants";
import { ATTEMPT_STATES as S } from "./assessmentRuntime.constants";
import type { LearnerDelivery } from "./assessmentRuntime.selectors";
import {
  LEARNER_RESULT_STATUSES as RESULT,
  LEARNER_ROUND_STATUSES as STATUS,
  type LearnerResultStatus,
  type LearnerRoundStatus,
} from "./learnerRounds.constants";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";

export type LearnerRound = {
  id: string;
  name: string;
  examTitle: string;
  classId: string | undefined;
  className: string | undefined;
  opensAt: string;
  closesAt: string;
  dueAt: string;
  status: LearnerRoundStatus;
  /** The hand-in to read the result from, and when it was handed in, once there is one. */
  attemptId?: string;
  submittedAt?: string;
};
export type LearnerResult = {
  attemptId: string;
  roundId: string;
  name: string;
  examTitle: string;
  classId: string | undefined;
  className: string | undefined;
  submittedAt: string;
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
const isClassRound = (delivery: LearnerDelivery) => delivery.sourceKind === SOURCE.STANDALONE;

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

/** The exams assigned to this student's classes, soonest due first; practice and course rounds are not part of it. */
export function learnerRounds(deliveries: readonly LearnerDelivery[], nowIso: string): LearnerRound[] {
  const now = Date.parse(nowIso);
  return deliveries
    .filter(
      (delivery) =>
        isClassRound(delivery) && !delivery.personalPractice && delivery.state !== SESSION_STATES.CANCELLED,
    )
    .map((delivery): LearnerRound => {
      const submitted = delivery.history.findLast((attempt) => attempt.state === S.SUBMITTED);
      return {
        id: delivery.id,
        name: delivery.name,
        examTitle: delivery.title,
        classId: delivery.classId,
        className: delivery.className,
        opensAt: delivery.opensAt,
        closesAt: delivery.closesAt,
        dueAt: delivery.dueAt,
        status: statusOf(delivery, now),
        ...(submitted
          ? { attemptId: submitted.id, submittedAt: submitted.submittedAt ?? submitted.startedAt ?? "" }
          : {}),
      };
    })
    .sort((a, b) => dueKey(a) - dueKey(b));
}

/** Every hand-in of the student's class rounds, newest first, with the score only once it is published. */
export function learnerResults(deliveries: readonly LearnerDelivery[]): LearnerResult[] {
  return deliveries
    .filter((delivery) => isClassRound(delivery) && !delivery.personalPractice)
    .flatMap((delivery) =>
      delivery.history
        .filter((attempt) => attempt.state === S.SUBMITTED)
        .map((attempt): LearnerResult => {
          const released = attempt.score !== undefined;
          return {
            attemptId: attempt.id,
            roundId: delivery.id,
            name: delivery.name,
            examTitle: delivery.title,
            classId: delivery.classId,
            className: delivery.className,
            submittedAt: attempt.submittedAt ?? attempt.startedAt ?? "",
            status: released ? RESULT.RELEASED : RESULT.WAITING,
            ...(released ? { score: attempt.score, maximum: attempt.maximum } : {}),
          };
        }),
    )
    .sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));
}
