import { INSTRUCTOR_ERRORS as E } from "@/entities/instructor/model/instructor.constants";
import type { SelfStudyRun, SelfStudyRunCommand, SelfStudySet } from "./selfStudy.types";

type SelfStudyStore = { selfStudySets: SelfStudySet[]; selfStudyRuns: SelfStudyRun[] };

/** Records one practice in the sample store; a retried request with the same client id is answered from the stored run. */
export function recordSelfStudyRun<Store extends SelfStudyStore>(
  model: Store,
  command: SelfStudyRunCommand,
  learnerId: string,
  now: string,
): { ok: true; model: Store } | { ok: false; error: (typeof E)[keyof typeof E] } {
  if (!command.clientRunId.trim()) return { ok: false, error: E.REQUIRED };
  if (!model.selfStudySets.some((set) => set.id === command.setId && set.learnerId === learnerId))
    return { ok: false, error: E.NOT_FOUND };
  if (command.score !== null && (!Number.isInteger(command.score) || command.score < 0))
    return { ok: false, error: E.REQUIRED };
  if (command.score === null && !command.outcomes.length) return { ok: false, error: E.REQUIRED };
  const prior = model.selfStudyRuns.find(
    (run) => run.id === command.clientRunId && run.learnerId === learnerId,
  );
  if (prior)
    return prior.setId === command.setId &&
      prior.score === command.score &&
      prior.outcomes.length === command.outcomes.length
      ? { ok: true, model }
      : { ok: false, error: E.CONFLICT };
  const run: SelfStudyRun = {
    id: command.clientRunId,
    learnerId,
    setId: command.setId,
    score: command.score,
    outcomes: command.outcomes,
    at: now,
  };
  return { ok: true, model: { ...model, selfStudyRuns: [run, ...model.selfStudyRuns] } };
}
