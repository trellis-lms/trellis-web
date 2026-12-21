import { INSTRUCTOR_ERRORS as E } from "@/entities/instructor/model/instructor.constants";
import type { InstructorModel, InstructorResult } from "@/entities/instructor/model/instructor.types";
import { learnerDeliveries } from "./assessmentRuntime.selectors";
import type { RuntimeActor } from "./assessmentRuntime.types";
import { examReviewDecks } from "./reviewGames.selectors";
import type { ReviewGameRun, ReviewGameRunCommand } from "./reviewGames.types";

/**
 * Records a finished race on a released paper. Only a paper whose keys the student may see can be
 * played; a retried request with the same client id is answered from the stored run.
 */
export function applyReviewGameRun(
  model: InstructorModel,
  command: ReviewGameRunCommand,
  actor: RuntimeActor,
  learnerId: string,
): InstructorResult {
  if (!command.clientRunId.trim()) return { ok: false, error: E.REQUIRED };
  const prior = model.reviewGameRuns.find(
    (run) => run.id === command.clientRunId && run.learnerId === learnerId,
  );
  if (prior)
    return prior.roundId === command.roundId && prior.score === command.score
      ? { ok: true, model }
      : { ok: false, error: E.CONFLICT };
  const deck = examReviewDecks(learnerDeliveries(model, actor)).find(
    (item) => item.roundId === command.roundId,
  );
  if (!deck) return { ok: false, error: E.NOT_FOUND };
  if (!deck.items.length) return { ok: false, error: E.NOT_FOUND };
  if (!Number.isInteger(command.score) || command.score < 0) return { ok: false, error: E.REQUIRED };
  const run: ReviewGameRun = {
    id: command.clientRunId,
    learnerId,
    roundId: deck.roundId,
    attemptId: deck.attemptId,
    score: command.score,
    playedAt: actor.now,
  };
  return { ok: true, model: { ...model, reviewGameRuns: [run, ...model.reviewGameRuns] } };
}
