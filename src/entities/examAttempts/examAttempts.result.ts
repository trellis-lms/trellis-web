import { RESULT_STATUS } from "./examAttempts.constants";
import type { AttemptResult, ResultQuestion } from "./examAttempts.types";

export const RESULT_MARKS = {
  RIGHT: "right",
  PARTLY: "partly",
  WRONG: "wrong",
  UNANSWERED: "unanswered",
  WAITING: "waiting",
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

const SERVER_MARKS = {
  RIGHT: RESULT_MARKS.RIGHT,
  PARTLY: RESULT_MARKS.PARTLY,
  WRONG: RESULT_MARKS.WRONG,
  WAITING: RESULT_MARKS.WAITING,
} as const satisfies Record<NonNullable<ResultQuestion["mark"]>, ResultMark>;

function markOfPoints({ points, maxPoints }: ResultQuestion): ResultMark | undefined {
  if (points === undefined) return undefined;
  if (points >= maxPoints) return RESULT_MARKS.RIGHT;
  return points > 0 ? RESULT_MARKS.PARTLY : RESULT_MARKS.WRONG;
}

/**
 * How a question went; `undefined` while that is not open. The student's result names the mark, which
 * can be open while the points are not; a teacher's paper has points only.
 */
export function markOf(question: ResultQuestion): ResultMark | undefined {
  const mark = question.mark ? SERVER_MARKS[question.mark] : markOfPoints(question);
  return mark === RESULT_MARKS.WRONG && wasAnswered(question) === false ? RESULT_MARKS.UNANSWERED : mark;
}

/**
 * Whether the result page has more than "waiting" to show: a released result, or a paper still being
 * marked whose marked questions already show. Lists only say WAITING for the latter.
 */
export const hasResultToRead = ({ status, sections }: AttemptResult) =>
  status === RESULT_STATUS.RELEASED || Boolean(sections?.length);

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
