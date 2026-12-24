import { INSTRUCTOR_ERRORS as E } from "@/entities/instructor/model/instructor.constants";
import type { InstructorModel, InstructorResult } from "@/entities/instructor/model/instructor.types";
import { learnerDeliveries } from "../assessment/assessmentRuntime.selectors";
import type { RuntimeActor } from "../assessment/assessmentRuntime.types";
import { MISTAKE_SOURCES } from "./mistakes.constants";
import { isMistakeAnswerRight, mistakeNotebook } from "./mistakes.selectors";
import type { MistakeRetry, MistakeRetryCommand, QuestionMistake } from "./mistakes.types";

/**
 * Records one answer given again from the notebook. Only a question in the student's notebook can be
 * answered, and the store grades it; a retried request with the same client id is answered from the
 * stored one.
 */
export function recordMistakeRetry(
  model: InstructorModel,
  command: MistakeRetryCommand,
  actor: RuntimeActor,
  learnerId: string,
  now: string,
): InstructorResult {
  const { clientRetryId: id, roundId, revisionId, answer } = command;
  if (!id.trim()) return { ok: false, error: E.REQUIRED };
  const prior = model.mistakeRetries.find((item) => item.id === id && item.learnerId === learnerId);
  if (prior)
    return prior.roundId === roundId &&
      prior.revisionId === revisionId &&
      JSON.stringify(prior.answer) === JSON.stringify(answer)
      ? { ok: true, model }
      : { ok: false, error: E.CONFLICT };
  const entry = mistakeNotebook(model, learnerId, learnerDeliveries(model, actor)).entries.find(
    (item): item is QuestionMistake =>
      item.source !== MISTAKE_SOURCES.VIDEO &&
      item.questionId === revisionId &&
      item.origins.some((origin) => origin.key === `${item.source}:${roundId}`),
  );
  if (!entry) return { ok: false, error: E.NOT_FOUND };
  const retry: MistakeRetry = {
    id,
    learnerId,
    roundId,
    revisionId,
    isRight: isMistakeAnswerRight(entry.question, answer),
    answer,
    at: now,
  };
  return { ok: true, model: { ...model, mistakeRetries: [...model.mistakeRetries, retry] } };
}
