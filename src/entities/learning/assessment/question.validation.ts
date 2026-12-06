import { validStructuredPayload } from "./question.interactions";
import { COURSE_LANGUAGES, COURSE_SKILLS } from "../learning.constants";
import { QUESTION_DIFFICULTIES, QUESTION_KINDS } from "../studio/studio.constants";
import {
  AUTHORING_QUESTION_KINDS,
  BOOLEAN_OPTIONS,
  QUESTION_ERRORS,
  QUESTION_MIN_OPTIONS,
  QUESTION_MAX_OPTIONS,
  QUESTION_MIN_POINTS,
  QUESTION_MAX_POINTS,
} from "./question.constants";
import type { QuestionPayload } from "./question.types";
import { scoreUnits } from "./scoring";
export type QuestionValidationError = (typeof QUESTION_ERRORS)[keyof typeof QUESTION_ERRORS];
export function choiceQuestionKind(kind: QuestionPayload["kind"]): boolean {
  return (
    kind === QUESTION_KINDS.SINGLE_CHOICE ||
    kind === QUESTION_KINDS.MULTI_CHOICE ||
    kind === QUESTION_KINDS.TRUE_FALSE
  );
}
export function editableQuestionKind(kind: QuestionPayload["kind"]): boolean {
  return AUTHORING_QUESTION_KINDS.some((item) => item === kind);
}
export function validateQuestionPayload(payload: QuestionPayload): QuestionValidationError | null {
  if (!editableQuestionKind(payload.kind)) return QUESTION_ERRORS.UNSUPPORTED;
  if (
    !payload.prompt.trim() ||
    (!payload.subject?.trim() && !payload.language) ||
    (payload.language !== undefined && !Object.values(COURSE_LANGUAGES).includes(payload.language)) ||
    (payload.skill !== undefined && !Object.values(COURSE_SKILLS).includes(payload.skill)) ||
    !Object.values(QUESTION_DIFFICULTIES).includes(payload.difficulty)
  )
    return QUESTION_ERRORS.REQUIRED;
  if (
    scoreUnits(payload.points) === null ||
    payload.points < QUESTION_MIN_POINTS ||
    payload.points > QUESTION_MAX_POINTS
  )
    return QUESTION_ERRORS.POINTS;
  if (!validStructuredPayload(payload)) return QUESTION_ERRORS.KEY;
  if (choiceQuestionKind(payload.kind)) {
    if (
      payload.options.length < QUESTION_MIN_OPTIONS ||
      payload.options.length > QUESTION_MAX_OPTIONS ||
      payload.options.some((option) => !option.id.trim() || !option.text.trim()) ||
      new Set(payload.options.map((option) => option.id)).size !== payload.options.length ||
      new Set(payload.options.map((option) => option.text.trim())).size !== payload.options.length
    )
      return QUESTION_ERRORS.OPTIONS;
    if (payload.kind === QUESTION_KINDS.MULTI_CHOICE) {
      const keys = payload.correctOptionIds ?? [];
      if (
        !keys.length ||
        new Set(keys).size !== keys.length ||
        keys.some((id) => !payload.options.some((item) => item.id === id))
      )
        return QUESTION_ERRORS.KEY;
    } else if (!payload.options.some((item) => item.id === payload.correctOptionId))
      return QUESTION_ERRORS.KEY;
    if (
      payload.kind === QUESTION_KINDS.TRUE_FALSE &&
      (payload.options.length !== 2 ||
        !BOOLEAN_OPTIONS.every((option) => payload.options.some((item) => item.id === option.id)))
    )
      return QUESTION_ERRORS.OPTIONS;
  }
  if (
    payload.kind === QUESTION_KINDS.SHORT_ANSWER &&
    (!payload.acceptedAnswers.length ||
      payload.acceptedAnswers.some((answer) => !answer.trim()) ||
      new Set(payload.acceptedAnswers).size !== payload.acceptedAnswers.length)
  )
    return QUESTION_ERRORS.ANSWERS;
  if (payload.kind === QUESTION_KINDS.ESSAY && !payload.rationale.trim() && !payload.manualGrading)
    return QUESTION_ERRORS.REQUIRED;
  return null;
}
