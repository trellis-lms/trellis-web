import { prepTasks } from "./examPrep.tasks";
import { learnerDeliveries } from "../assessment/assessmentRuntime.selectors";
import { deliverySnapshot } from "../assessment/assessmentDelivery.selectors";
import { ATTEMPT_STATES } from "../assessment/assessmentRuntime.constants";
import { PACK_ITEM_KINDS as K } from "../studyPacks/studyPack.constants";
import { packItemKey } from "../studyPacks/studyPack.sources";
import {
  PREP_COVERAGE as C,
  PREP_LIMITS as L,
  PREP_PURPOSES as P,
  PRACTICE_CONFIDENCE as F,
  DEFAULT_PREP_QUOTAS,
  PREP_REASONS as R,
} from "./examPrep.constants";
import type { PracticeConfidence, PrepModels, PrepActor, ExamGoal, PrepInput } from "./examPrep.types";
export type PrepEvidence = {
  revisionId: string;
  attemptId: string;
  at: string;
  correct: boolean;
  confidence?: PracticeConfidence;
  purpose?: string;
  referenceRevisionId?: string;
};
/** Eligibility starts with the learner disclosure DTO; hidden official keys never become mistake evidence. */
export function prepEvidence(models: PrepModels, actor: PrepActor): PrepEvidence[] {
  if (!actor.available || actor.guest) return [];
  return learnerDeliveries(models.content, actor)
    .flatMap((delivery) =>
      delivery.history.flatMap((history) => {
        if (history.state !== ATTEMPT_STATES.SUBMITTED || !history.answers || !history.releasedResponses)
          return [];
        const attempt = models.content.assessmentAttempts.find((a) => a.id === history.id),
          session = models.content.assessmentSessions.find((s) => s.id === delivery.id);
        const snapshot = session && deliverySnapshot(models.content, session);
        if (!attempt?.submittedAt || !snapshot) return [];
        return attempt.answers.flatMap((answer) => {
          const maximum = snapshot.pointUnits[answer.revisionId] ?? 0;
          if (
            answer.points === null ||
            maximum <= 0 ||
            !history.answers?.some((a) => a.revisionId === answer.revisionId)
          )
            return [];
          const personal = attempt.source?.kind === "personalPractice" ? attempt.source : undefined;
          return [
            {
              revisionId: answer.revisionId,
              attemptId: attempt.id,
              at: attempt.submittedAt ?? actor.now,
              correct: Math.round(answer.points * 100) === maximum,
              confidence: actor.personalization ? answer.confidence : undefined,
              purpose: personal ? personal.purpose : undefined,
              referenceRevisionId: personal ? personal.referenceRevisionId : undefined,
            },
          ];
        });
      }),
    )
    .sort((a, b) => a.at.localeCompare(b.at));
}
export function questionEvidence(evidence: PrepEvidence[], revisionId: string) {
  const history = evidence.filter((e) => e.revisionId === revisionId),
    last = history.at(-1),
    wrong = history.filter((e) => !e.correct),
    lastWrong = wrong.at(-1);
  const delayed = lastWrong
    ? history.findLast(
        (e) =>
          e.correct &&
          e.purpose === P.DELAYED &&
          Date.parse(e.at) - Date.parse(lastWrong.at) >= L.DELAY_HOURS * 60 * L.MINUTE_MS,
      )
    : undefined;
  const transfer = lastWrong
    ? evidence.findLast(
        (e) =>
          e.correct &&
          e.purpose === P.ALTERNATE &&
          e.referenceRevisionId === revisionId &&
          Date.parse(e.at) - Date.parse(lastWrong.at) >= L.DELAY_HOURS * 60 * L.MINUTE_MS,
      )
    : undefined;
  return {
    history,
    last,
    wrong,
    lastWrong,
    delayed,
    transfer,
    uncertain: Boolean(last?.correct && last.confidence && last.confidence !== F.CERTAIN),
  };
}
export function goalCoverage(
  models: PrepModels,
  goal: ExamGoal,
  actor: PrepActor,
  evidence = prepEvidence(models, actor),
) {
  const counts = { unattempted: 0, needsReview: 0, practiced: 0, delayedPassed: 0 },
    tasks = prepTasks(models.learning).filter((t) => t.ownerId === actor.userId && t.goalId === goal.id);
  const items = goal.items.map((ref) => {
    const key = packItemKey(ref),
      completed = tasks.some((t) => t.completed.some((c) => c.key === key)),
      manual = tasks.some((t) => t.completed.some((c) => c.key === key && c.method === "manual")),
      info = ref.kind === K.QUESTION ? questionEvidence(evidence, ref.revisionId) : null,
      recall =
        ref.kind === K.RECALL
          ? models.learning.recallLog.findLast(
              (r) =>
                r.itemId === ref.itemId &&
                r.ownerId === actor.userId &&
                (r.contentRevision ?? r.previousRevision) === ref.revision,
            )
          : undefined;
    const state =
      info?.delayed || info?.transfer
        ? C.DELAYED
        : (info?.last && (!info.last.correct || info.uncertain)) ||
            recall?.rating === "again" ||
            recall?.rating === "hard"
          ? C.REVIEW
          : info?.last || completed || recall
            ? C.PRACTICED
            : C.UNATTEMPTED;
    counts[state] += 1;
    return { key, ref, state, manual, evidence: info };
  });
  const evaluated = items.flatMap((i) => (i.evidence?.last ? [i.evidence.last] : [])),
    confidence = actor.personalization ? evaluated.filter((e) => e.confidence) : [];
  return {
    counts,
    total: items.length,
    items,
    evaluatedCount: evaluated.length,
    accuracy: evaluated.length ? (100 * evaluated.filter((e) => e.correct).length) / evaluated.length : null,
    confidenceCount: confidence.length,
    certainCount: confidence.filter((e) => e.confidence === F.CERTAIN).length,
    manualCount: items.filter((i) => i.manual).length,
  };
}
export function itemDueAt(
  models: PrepModels,
  goal: ExamGoal,
  key: string,
  actor: PrepActor,
  evidence = prepEvidence(models, actor),
): string | null {
  const ref = goal.items.find((i) => packItemKey(i) === key);
  if (!ref) return null;
  if (ref.kind === K.RECALL)
    return (
      models.learning.library.find((e) => e.id === ref.itemId && e.ownerId === ref.ownerId)?.dueAt ?? null
    );
  const info = ref.kind === K.QUESTION ? questionEvidence(evidence, ref.revisionId) : null;
  if (info?.last)
    return new Date(
      Date.parse(info.last.at) +
        (!info.last.correct ? L.REVIEW_MINUTES : info.uncertain ? 1440 : 4320) * L.MINUTE_MS,
    ).toISOString();
  const completedAt = prepTasks(models.learning)
    .filter(
      (t) =>
        t.goalId === goal.id &&
        t.ownerId === actor.userId &&
        t.completedAt &&
        t.completed.some((c) => c.key === key),
    )
    .map((t) => t.completedAt ?? "")
    .sort()
    .at(-1);
  return completedAt ? new Date(Date.parse(completedAt) + L.DAY_MS).toISOString() : null;
}
export function prepRecommendations(models: PrepModels, goal: ExamGoal, input: PrepInput) {
  const evidence = prepEvidence(models, input.actor),
    coverage = goalCoverage(models, goal, input.actor, evidence),
    quotas = models.learning.prepQuotas[input.actor.userId] ?? DEFAULT_PREP_QUOTAS;
  const counts: Record<string, number> = {};
  return coverage.items
    .flatMap((item) => {
      const due = itemDueAt(models, goal, item.key, input.actor, evidence),
        info = item.evidence;
      const reason = !input.actor.personalization
        ? item.state === C.UNATTEMPTED
          ? R.NEW
          : null
        : due && due <= input.actor.now
          ? R.DUE
          : info?.lastWrong &&
              !info.delayed &&
              Date.parse(input.actor.now) - Date.parse(info.lastWrong.at) >= L.DAY_MS
            ? R.DELAYED
            : info?.last && !info.last.correct
              ? R.WRONG
              : info?.uncertain
                ? R.UNCERTAIN
                : item.state === C.UNATTEMPTED
                  ? R.NEW
                  : null;
      return reason ? [{ key: item.key, ref: item.ref, reason, due }] : [];
    })
    .sort((a, b) => Object.values(R).indexOf(a.reason) - Object.values(R).indexOf(b.reason))
    .filter((item) => {
      counts[item.reason] = (counts[item.reason] ?? 0) + 1;
      return (counts[item.reason] ?? 0) <= quotas[item.reason];
    });
}
