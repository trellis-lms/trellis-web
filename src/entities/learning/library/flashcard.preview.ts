import {
  LEARNER_ERRORS as E,
  LEARNER_IDENTITIES,
  LEARNER_PERSONAS,
  LEARNER_NOW,
  LEARNER_OUTCOMES,
} from "../preview/learnerPreview.constants";
import {
  RECALL_ALGORITHM_VERSION,
  RECALL_INTERVAL_MINUTES,
  RECALL_MS_PER_MINUTE,
} from "./flashcard.constants";
import { SAVED_KINDS } from "./library.types";
import type { RecallCommand, RecallRating, RecallResult, RecallLog } from "./flashcard.types";
import type { LearnerPreviewModel, LearnerPersona, LearnerOutcome } from "../preview/learnerPreview.types";
export function recallDueAt(rating: RecallRating): string {
  return new Date(
    Date.parse(LEARNER_NOW) + RECALL_INTERVAL_MINUTES[rating] * RECALL_MS_PER_MINUTE,
  ).toISOString();
}
export function applyRecallCommand(
  model: LearnerPreviewModel,
  command: RecallCommand,
  persona: LearnerPersona,
  outcome: LearnerOutcome,
): { model: LearnerPreviewModel; result: RecallResult } {
  const fail = (error: (typeof E)[keyof typeof E]) => ({ model, result: { ok: false as const, error } });
  if (persona === LEARNER_PERSONAS.NONE) return fail(E.NOT_FOUND);
  const ownerId = LEARNER_IDENTITIES[persona].id;
  const prior = model.recallLog.find(
    (item) => item.id === command.clientReviewId && item.ownerId === ownerId,
  );
  if (prior)
    return prior.itemId === command.itemId && prior.rating === command.rating
      ? { model, result: { ok: true, dueAt: prior.dueAt, duplicate: true } }
      : fail(E.CONFLICT);
  const entry = model.library.find(
    (item) => item.id === command.itemId && item.ownerId === ownerId && item.kind !== SAVED_KINDS.LESSON,
  );
  if (!entry) return fail(E.NOT_FOUND);
  if (!command.clientReviewId.trim()) return fail(E.REQUIRED);
  if (entry.revision !== command.expectedRevision || entry.dueAt > LEARNER_NOW) return fail(E.CONFLICT);
  if (outcome !== LEARNER_OUTCOMES.SUCCESS) return fail(outcome);
  const log: RecallLog = {
    id: command.clientReviewId,
    ownerId,
    itemId: entry.id,
    term: entry.term,
    rating: command.rating,
    reviewedAt: LEARNER_NOW,
    dueAt: recallDueAt(command.rating),
    algorithmVersion: RECALL_ALGORITHM_VERSION,
    previousRevision: entry.revision,
  };
  return {
    model: {
      ...model,
      revision: model.revision + 1,
      recallLog: [...model.recallLog, log],
      library: model.library.map((item) =>
        item.id === entry.id ? { ...item, dueAt: log.dueAt, revision: item.revision + 1 } : item,
      ),
    },
    result: { ok: true, dueAt: log.dueAt },
  };
}
