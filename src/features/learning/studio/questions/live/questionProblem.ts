import { choiceQuestionKind } from "@/entities/instructor/questions/questionAuthoring.validation";
import {
  QUESTION_MAX_OPTIONS,
  QUESTION_MIN_OPTIONS,
} from "@/entities/learning/assessment/question.constants";
import type { QuestionPayload } from "@/entities/learning/assessment/question.types";
import { QUESTION_KINDS as K } from "@/entities/learning/studio/studio.constants";

const distinct = (values: readonly string[]) => new Set(values).size === values.length;
const filled = (items: readonly { text: string }[]) => items.every((item) => item.text.trim());
const sized = (items: readonly unknown[]) =>
  items.length >= QUESTION_MIN_OPTIONS && items.length <= QUESTION_MAX_OPTIONS;

/**
 * The first thing the server would refuse, named for the field the teacher has to change. The
 * message keys are under `instructor.live.problems`.
 */
export function questionProblem(payload: QuestionPayload) {
  if (!payload.prompt.trim()) return "prompt";
  if (choiceQuestionKind(payload.kind)) {
    const { options } = payload;
    const texts = options.map((option) => option.text.trim());
    if (!sized(options) || !filled(options) || !distinct(texts))
      return payload.statementGroup ? "statements" : "options";
    // A statement set may have every statement false.
    if (payload.statementGroup) return null;
    if (payload.kind === K.MULTI_CHOICE) return payload.correctOptionIds?.length ? null : "multipleKey";
    return options.some((option) => option.id === payload.correctOptionId) ? null : "singleKey";
  }
  if (payload.kind === K.SHORT_ANSWER)
    return payload.acceptedAnswers.length && distinct(payload.acceptedAnswers) ? null : "answers";
  if (payload.kind === K.MATCHING) {
    const { left = [], right = [], answer = [] } = payload.matching ?? {};
    if (!sized(left)) return "matchingSize";
    if (!filled(left) || !filled(right)) return "matchingSides";
    return answer.length === left.length && distinct(answer.map((pair) => pair.rightId))
      ? null
      : "matchingPairs";
  }
  if (payload.kind === K.ORDERING) {
    const { items = [], answer = [] } = payload.ordering ?? {};
    if (!sized(items)) return "orderingSize";
    if (!filled(items)) return "orderingText";
    return answer.length === items.length && answer.every(Boolean) && distinct(answer)
      ? null
      : "orderingPositions";
  }
  return null;
}
