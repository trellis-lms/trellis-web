import { COURSE_LANGUAGES, COURSE_SKILLS } from "@/entities/learning/learning.constants";
import { QUESTION_DIFFICULTIES, QUESTION_KINDS } from "@/entities/learning/studio.constants";
import {
  AUTHORING_QUESTION_KINDS,
  QUESTION_ERRORS,
  QUESTION_MIN_POINTS,
  QUESTION_MAX_POINTS,
  QUESTION_MIN_OPTIONS,
  QUESTION_MAX_OPTIONS,
} from "./questionAuthoring.constants";
import type {
  AuthoredRevision,
  QuestionAuthoringError,
  QuestionFormValue,
  QuestionPayload,
} from "./questionAuthoring.types";
export function editableQuestionKind(kind: QuestionPayload["kind"]): boolean {
  return AUTHORING_QUESTION_KINDS.some((item) => item === kind);
}
export function questionFormOf(revision: AuthoredRevision): QuestionFormValue {
  const payload = revision.payload;
  return {
    ...structuredClone(payload),
    points: String(payload.points),
    acceptedAnswersText: payload.acceptedAnswers.join("\n"),
    nextOptionNumber: payload.options.length + 1,
  };
}
export function questionPayloadOf(input: QuestionFormValue): QuestionPayload {
  return {
    prompt: input.prompt.trim(),
    kind: input.kind,
    points: Number(input.points),
    difficulty: input.difficulty,
    language: input.language,
    skill: input.skill,
    options:
      input.kind === QUESTION_KINDS.SINGLE_CHOICE
        ? input.options.map((item) => ({ id: item.id, text: item.text.trim() }))
        : [],
    correctOptionId: input.kind === QUESTION_KINDS.SINGLE_CHOICE ? input.correctOptionId : "",
    acceptedAnswers:
      input.kind === QUESTION_KINDS.SHORT_ANSWER
        ? input.acceptedAnswersText
            .split("\n")
            .map((answer) => answer.trim())
            .filter(Boolean)
        : [],
    rationale: input.rationale.trim(),
  };
}
export function validateQuestionPayload(payload: QuestionPayload): QuestionAuthoringError | null {
  if (!editableQuestionKind(payload.kind)) return QUESTION_ERRORS.UNSUPPORTED;
  if (
    !payload.prompt.trim() ||
    !Object.values(COURSE_LANGUAGES).includes(payload.language) ||
    !Object.values(COURSE_SKILLS).includes(payload.skill) ||
    !Object.values(QUESTION_DIFFICULTIES).includes(payload.difficulty)
  )
    return QUESTION_ERRORS.REQUIRED;
  if (
    !Number.isInteger(payload.points) ||
    payload.points < QUESTION_MIN_POINTS ||
    payload.points > QUESTION_MAX_POINTS
  )
    return QUESTION_ERRORS.POINTS;
  if (payload.kind === QUESTION_KINDS.SINGLE_CHOICE) {
    if (
      payload.options.length < QUESTION_MIN_OPTIONS ||
      payload.options.length > QUESTION_MAX_OPTIONS ||
      payload.options.some((option) => !option.id.trim() || !option.text.trim()) ||
      new Set(payload.options.map((option) => option.id)).size !== payload.options.length ||
      new Set(payload.options.map((option) => option.text.trim())).size !== payload.options.length
    )
      return QUESTION_ERRORS.OPTIONS;
    if (!payload.options.some((item) => item.id === payload.correctOptionId)) return QUESTION_ERRORS.KEY;
  }
  if (
    payload.kind === QUESTION_KINDS.SHORT_ANSWER &&
    (!payload.acceptedAnswers.length ||
      payload.acceptedAnswers.some((answer) => !answer.trim()) ||
      new Set(payload.acceptedAnswers).size !== payload.acceptedAnswers.length)
  )
    return QUESTION_ERRORS.ANSWERS;
  return null;
}
