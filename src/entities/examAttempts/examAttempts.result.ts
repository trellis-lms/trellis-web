import type { AttemptResult, ResultQuestion } from "./examAttempts.types";

export const RESULT_MARKS = {
  RIGHT: "right",
  PARTLY: "partly",
  WRONG: "wrong",
  UNANSWERED: "unanswered",
} as const;
export type ResultMark = (typeof RESULT_MARKS)[keyof typeof RESULT_MARKS];

const hasText = (value: string | undefined) => Boolean(value?.trim());

/** Whether the student gave any answer; `undefined` while their answers are not open to them. */
export function wasAnswered({ response }: ResultQuestion): boolean | undefined {
  if (!response) return undefined;
  return Boolean(
    response.optionIds?.length ||
    typeof response.value === "boolean" ||
    response.statementAnswers?.length ||
    hasText(response.text) ||
    response.pairs?.length ||
    response.orderedIds?.length,
  );
}

/** How a question went; `undefined` while its points are not open to the student. */
export function markOf(question: ResultQuestion): ResultMark | undefined {
  if (question.points === undefined) return undefined;
  if (question.points >= question.maxPoints) return RESULT_MARKS.RIGHT;
  if (question.points > 0) return RESULT_MARKS.PARTLY;
  return wasAnswered(question) === false ? RESULT_MARKS.UNANSWERED : RESULT_MARKS.WRONG;
}

export const RESULT_PARTS = {
  SCORE: "score",
  RESPONSES: "responses",
  ANSWERS: "answers",
} as const;
export type ResultPart = (typeof RESULT_PARTS)[keyof typeof RESULT_PARTS];

/**
 * The parts nothing on the page shows. The server leaves a shut part out of the answer instead of
 * naming it, so it is read from what is missing on every question.
 */
export function shutPartsOf(result: AttemptResult): ResultPart[] {
  const questions = (result.sections ?? []).flatMap((section) => section.questions);
  return [
    ...(result.score === undefined ? [RESULT_PARTS.SCORE] : []),
    ...(questions.some((question) => question.response) ? [] : [RESULT_PARTS.RESPONSES]),
    ...(questions.some((question) => question.answerKey) ? [] : [RESULT_PARTS.ANSWERS]),
  ];
}
