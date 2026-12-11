import {
  LEARNER_ERRORS as E,
  LEARNER_IDENTITIES,
  LEARNER_PERSONAS,
  LEARNER_NOW,
  LEARNER_OUTCOMES,
} from "../preview/learnerPreview.constants";
import {
  RECALL_RATINGS,
  RECALL_ALGORITHM_VERSION,
  RECALL_INTERVAL_MINUTES,
  RECALL_MS_PER_MINUTE,
} from "./flashcard.constants";
import { learnerCanReadSource } from "../preview/learnerPreview.selectors";
import { LEARNER_ACCESS } from "../preview/learnerPreview.constants";
import { SAVED_KINDS } from "./library.types";
import type { RecallCommand, RecallRating, RecallResult, RecallLog } from "./flashcard.types";
import type { LearnerPreviewModel, LearnerPersona, LearnerOutcome } from "../preview/learnerPreview.types";
export function recallDueAt(rating: RecallRating, now = LEARNER_NOW): string {
  return new Date(Date.parse(now) + RECALL_INTERVAL_MINUTES[rating] * RECALL_MS_PER_MINUTE).toISOString();
}
export function applyRecallCommand(
  model: LearnerPreviewModel,
  command: RecallCommand,
  persona: LearnerPersona,
  outcome: LearnerOutcome,
  injected?: { ownerId: string; now: string; available: boolean },
): { model: LearnerPreviewModel; result: RecallResult } {
  const fail = (error: (typeof E)[keyof typeof E]) => ({ model, result: { ok: false as const, error } });
  if (persona === LEARNER_PERSONAS.NONE) return fail(E.NOT_FOUND);
  const ownerId = injected?.ownerId ?? LEARNER_IDENTITIES[persona].id,
    now = injected?.now ?? LEARNER_NOW;
  if (
    (injected && !injected.available) ||
    !Number.isFinite(Date.parse(now)) ||
    !Object.values(RECALL_RATINGS).includes(command.rating)
  )
    return fail(E.NOT_FOUND);
  const prior = model.recallLog.find(
    (item) => item.id === command.clientReviewId && item.ownerId === ownerId,
  );
  if (prior)
    return prior.itemId === command.itemId &&
      prior.rating === command.rating &&
      prior.previousRevision === command.expectedRevision
      ? { model, result: { ok: true, dueAt: prior.dueAt, duplicate: true } }
      : fail(E.CONFLICT);
  const entry = model.library.find(
    (item) => item.id === command.itemId && item.ownerId === ownerId && item.kind !== SAVED_KINDS.LESSON,
  );
  if (!entry) return fail(E.NOT_FOUND);
  if (!entry.personal) {
    const source = model.sources.find((s) => s.id === entry.sourceId);
    if (!source || !learnerCanReadSource(model, persona, LEARNER_ACCESS.AVAILABLE, source))
      return fail(E.NOT_FOUND);
  }
  if (!command.clientReviewId.trim()) return fail(E.REQUIRED);
  if (entry.revision !== command.expectedRevision || entry.dueAt > now) return fail(E.CONFLICT);
  if (outcome !== LEARNER_OUTCOMES.SUCCESS) return fail(outcome);
  const log: RecallLog = {
    id: command.clientReviewId,
    ownerId,
    itemId: entry.id,
    term: entry.term,
    rating: command.rating,
    reviewedAt: now,
    dueAt: recallDueAt(command.rating, now),
    algorithmVersion: RECALL_ALGORITHM_VERSION,
    contentRevision: entry.contentRevision ?? entry.revision,
    previousRevision: entry.revision,
  };
  return {
    model: {
      ...model,
      revision: model.revision + 1,
      recallLog: [...model.recallLog, log],
      library: model.library.map((item) =>
        item.id === entry.id
          ? {
              ...item,
              contentRevision: item.contentRevision ?? item.revision,
              dueAt: log.dueAt,
              revision: item.revision + 1,
            }
          : item,
      ),
    },
    result: { ok: true, dueAt: log.dueAt },
  };
}
