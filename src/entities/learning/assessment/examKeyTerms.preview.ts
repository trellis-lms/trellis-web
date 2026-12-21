import {
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES as O,
  INSTRUCTOR_PERSONAS as P,
} from "@/entities/instructor/model/instructor.constants";
import type {
  InstructorActor,
  InstructorModel,
  InstructorResult,
} from "@/entities/instructor/model/instructor.types";
import { isPartOfSpeech } from "@/entities/learning/review/review.constants";
import type { StandaloneAssessment } from "./assessmentDefinition.types";
import {
  KEY_TERM_ACTIONS as A,
  KEY_TERM_ERRORS as KE,
  KEY_TERM_ID_PREFIX,
  KEY_TERM_LIMITS as LIMITS,
} from "./examKeyTerms.constants";
import type { ExamKeyTerm, KeyTermCommand, KeyTermDraft } from "./examKeyTerms.types";

const WHITESPACE = /\s+/g;
const squash = (value: string) => value.trim().replace(WHITESPACE, " ");
/** Two spellings of one word are the same term: "Deadline" and "deadline " must not both be listed. */
const wordKey = (word: string) => squash(word).toLowerCase();

function cleanDraft(
  draft: KeyTermDraft,
): Omit<ExamKeyTerm, "id" | "createdAt" | "updatedAt" | "revision"> | null {
  const word = squash(draft.word),
    meaning = squash(draft.meaning),
    example = squash(draft.example);
  const valid =
    word.length > 0 &&
    word.length <= LIMITS.WORD &&
    meaning.length > 0 &&
    meaning.length <= LIMITS.MEANING &&
    example.length <= LIMITS.EXAMPLE &&
    (draft.partOfSpeech === null || isPartOfSpeech(draft.partOfSpeech));
  return valid ? { word, meaning, partOfSpeech: draft.partOfSpeech, example: example || null } : null;
}

function withTerms(
  model: InstructorModel,
  exam: StandaloneAssessment,
  keyTerms: ExamKeyTerm[],
  keyTermSequence = exam.keyTermSequence,
): InstructorModel {
  return {
    ...model,
    standaloneAssessments: model.standaloneAssessments.map((item) =>
      item.id === exam.id ? { ...exam, keyTerms, keyTermSequence } : item,
    ),
  };
}

/**
 * The teacher's writes on an exam's key terms. Owner only, and never a new exam revision: the terms
 * are a study aid next to the paper, not part of what is graded.
 */
export function applyKeyTermCommand(
  model: InstructorModel,
  command: KeyTermCommand,
  actor: InstructorActor,
): InstructorResult {
  if (actor.persona !== P.PERSONAL || !actor.userId) return { ok: false, error: E.FORBIDDEN };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  const exam = model.standaloneAssessments.find((item) => item.id === command.assessmentId);
  if (!exam || exam.ownerId !== actor.userId) return { ok: false, error: E.NOT_FOUND };
  const now = actor.now ?? "";
  if (command.kind === A.ADD) {
    const clean = cleanDraft(command.term);
    if (!clean) return { ok: false, error: KE.INVALID };
    if (exam.keyTerms.length >= LIMITS.TERMS) return { ok: false, error: KE.LIMIT };
    if (exam.keyTerms.some((item) => wordKey(item.word) === wordKey(clean.word)))
      return { ok: false, error: KE.DUPLICATE };
    const term: ExamKeyTerm = {
      ...clean,
      id: `${KEY_TERM_ID_PREFIX}${exam.id}-${exam.keyTermSequence + 1}`,
      createdAt: now,
      updatedAt: now,
      revision: 1,
    };
    return { ok: true, model: withTerms(model, exam, [...exam.keyTerms, term], exam.keyTermSequence + 1) };
  }
  const term = exam.keyTerms.find((item) => item.id === command.termId);
  if (!term) return { ok: false, error: E.NOT_FOUND };
  if (term.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
  if (command.kind === A.REMOVE)
    return {
      ok: true,
      model: withTerms(
        model,
        exam,
        exam.keyTerms.filter((item) => item.id !== term.id),
      ),
    };
  const clean = cleanDraft(command.term);
  if (!clean) return { ok: false, error: KE.INVALID };
  if (exam.keyTerms.some((item) => item.id !== term.id && wordKey(item.word) === wordKey(clean.word)))
    return { ok: false, error: KE.DUPLICATE };
  return {
    ok: true,
    model: withTerms(
      model,
      exam,
      exam.keyTerms.map((item) =>
        item.id === term.id ? { ...item, ...clean, updatedAt: now, revision: item.revision + 1 } : item,
      ),
    ),
  };
}
