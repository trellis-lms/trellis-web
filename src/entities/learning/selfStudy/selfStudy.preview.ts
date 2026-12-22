import { INSTRUCTOR_ERRORS as E } from "@/entities/instructor/model/instructor.constants";
import type { InstructorModel, InstructorResult } from "@/entities/instructor/model/instructor.types";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import { identifyQuestions } from "./selfStudy.questions";
import { SELF_STUDY_LIMITS as L } from "./selfStudy.constants";
import type { SaveSelfStudySetCommand, SelfStudyRun, SelfStudyRunCommand } from "./selfStudy.types";

const ownSet = (model: InstructorModel, learnerId: string, setId: string) =>
  model.selfStudySets.find((set) => set.id === setId && set.learnerId === learnerId);

/**
 * Creates or changes a student's own set. Only its owner may change it; a retried create with the
 * same client id changes the set it made instead of making a second one.
 */
export function saveSelfStudySet(
  model: InstructorModel,
  command: SaveSelfStudySetCommand,
  learnerId: string,
  now: string,
): InstructorResult {
  const title = command.title.trim();
  const subject = command.subject.trim();
  if (!title || !command.text.trim() || !command.clientSetId.trim()) return { ok: false, error: E.REQUIRED };
  if (title.length > L.TITLE || subject.length > L.SUBJECT || command.text.length > L.TEXT)
    return { ok: false, error: E.REQUIRED };
  const id = command.setId ?? command.clientSetId;
  const prior = ownSet(model, learnerId, id);
  if (command.setId && !prior) return { ok: false, error: E.NOT_FOUND };
  // Another student's set with this id is not theirs to change, and must not read as missing either.
  if (!prior && model.selfStudySets.some((set) => set.id === id)) return { ok: false, error: E.CONFLICT };
  const questions = identifyQuestions(parseExamText(command.text).questions, prior?.questions ?? [], () =>
    crypto.randomUUID(),
  ).map((question) => ({ id: question.id, content: question.content }));
  const next = prior
    ? { ...prior, title, subject, text: command.text, questions, updatedAt: now }
    : { id, learnerId, title, subject, text: command.text, questions, createdAt: now, updatedAt: now };
  return {
    ok: true,
    model: {
      ...model,
      selfStudySets: prior
        ? model.selfStudySets.map((set) => (set.id === id ? next : set))
        : [next, ...model.selfStudySets],
    },
  };
}

/** Deletes a student's own set and its practice history; nobody else holds a copy. */
export function deleteSelfStudySet(
  model: InstructorModel,
  setId: string,
  learnerId: string,
): InstructorResult {
  if (!ownSet(model, learnerId, setId)) return { ok: false, error: E.NOT_FOUND };
  return {
    ok: true,
    model: {
      ...model,
      selfStudySets: model.selfStudySets.filter((set) => set.id !== setId),
      selfStudyRuns: model.selfStudyRuns.filter((run) => run.setId !== setId),
    },
  };
}

/** Records one practice of a set; a retried request with the same client id is answered from the stored run. */
export function recordSelfStudyRun(
  model: InstructorModel,
  command: SelfStudyRunCommand,
  learnerId: string,
  now: string,
): InstructorResult {
  if (!command.clientRunId.trim()) return { ok: false, error: E.REQUIRED };
  if (!ownSet(model, learnerId, command.setId)) return { ok: false, error: E.NOT_FOUND };
  if (command.score !== null && (!Number.isInteger(command.score) || command.score < 0))
    return { ok: false, error: E.REQUIRED };
  if (command.score === null && !command.outcomes.length) return { ok: false, error: E.REQUIRED };
  const prior = model.selfStudyRuns.find((run) => run.id === command.clientRunId);
  if (prior)
    return prior.learnerId === learnerId &&
      prior.setId === command.setId &&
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
