import { BOOLEAN_OPTIONS } from "@/entities/learning/assessment/question.constants";
import type { PaperQuestion, RuntimeResponse } from "@/entities/learning/assessment/assessmentRuntime.types";
import { QUESTION_KINDS as K, type QuestionKind } from "@/entities/learning/studio/studio.constants";
import { ATTEMPT_QUESTION_TYPES as T } from "./examAttempts.constants";
import type { AnswerResponse, AttemptQuestion, AttemptQuestionType, AttemptView } from "./examAttempts.types";

/*
 * The server's paper and answers in the shapes the exam page already draws (`PaperQuestion`,
 * `RuntimeResponse`), and back. One answer carries only the part of its question's type.
 */

const KINDS: Record<AttemptQuestionType, QuestionKind> = {
  [T.SINGLE_CHOICE]: K.SINGLE_CHOICE,
  [T.MULTIPLE_CHOICE]: K.MULTI_CHOICE,
  [T.TRUE_FALSE]: K.TRUE_FALSE,
  // Drawn by its statements, not as lettered choices.
  [T.TRUE_FALSE_GROUP]: K.MULTI_CHOICE,
  [T.SHORT_ANSWER]: K.SHORT_ANSWER,
  [T.PAIR]: K.MATCHING,
  [T.ORDERING]: K.ORDERING,
  [T.ESSAY]: K.ESSAY,
};

const [TRUE_OPTION, FALSE_OPTION] = BOOLEAN_OPTIONS;

const entries = (list: readonly { id?: string; text?: string }[] | undefined) =>
  (list ?? []).map((entry) => ({ id: entry.id ?? "", text: entry.text ?? "" }));

function toPaperQuestion(question: AttemptQuestion): PaperQuestion {
  const { content } = question;
  const base = {
    revisionId: question.questionRevisionId,
    kind: KINDS[question.type],
    prompt: question.prompt,
    options: [] as PaperQuestion["options"],
  };
  switch (question.type) {
    case T.SINGLE_CHOICE:
    case T.MULTIPLE_CHOICE:
      return { ...base, options: entries(content.options) };
    case T.TRUE_FALSE:
      return { ...base, options: BOOLEAN_OPTIONS.map((option) => ({ ...option })) };
    case T.TRUE_FALSE_GROUP:
      return { ...base, statements: entries(content.statements) };
    case T.PAIR:
      return {
        ...base,
        matching: { left: entries(content.leftEntries), right: entries(content.rightEntries) },
      };
    case T.ORDERING:
      return { ...base, ordering: { items: entries(content.items) } };
    case T.SHORT_ANSWER:
    case T.ESSAY:
      return base;
  }
}

/** Every question in the attempt's order; the first of a named section carries its title. */
export function toPaperQuestions(view: AttemptView): PaperQuestion[] {
  const named = view.sections.length > 1;
  return view.sections.flatMap((section) =>
    section.questions.map((question, index) => {
      const paper = toPaperQuestion(question);
      return index === 0 && named && section.title.trim() ? { ...paper, sectionTitle: section.title } : paper;
    }),
  );
}

/** The question types of a paper by revision id, which the answers are written for. */
export function questionTypesOf(view: AttemptView): Map<string, AttemptQuestionType> {
  return new Map(
    view.sections.flatMap((section) => section.questions.map((q) => [q.questionRevisionId, q.type] as const)),
  );
}

/** A stored answer (or none) as the exam page holds it. */
export function toRuntimeResponse(
  revisionId: string,
  type: AttemptQuestionType,
  stored: AnswerResponse | undefined,
): RuntimeResponse {
  const response: RuntimeResponse = { revisionId, selectedOptionIds: [], text: "" };
  if (!stored) return response;
  switch (type) {
    case T.SINGLE_CHOICE:
    case T.MULTIPLE_CHOICE:
      return { ...response, selectedOptionIds: [...(stored.optionIds ?? [])] };
    case T.TRUE_FALSE: {
      const option = stored.value === undefined ? undefined : stored.value ? TRUE_OPTION : FALSE_OPTION;
      return { ...response, selectedOptionIds: option ? [option.id] : [] };
    }
    case T.TRUE_FALSE_GROUP:
      return {
        ...response,
        statementAnswers: (stored.statementAnswers ?? []).flatMap((answer) =>
          answer.statementId && answer.value !== undefined
            ? [{ statementId: answer.statementId, value: answer.value }]
            : [],
        ),
      };
    case T.SHORT_ANSWER:
    case T.ESSAY:
      return { ...response, text: stored.text ?? "" };
    case T.PAIR:
      return {
        ...response,
        pairs: (stored.pairs ?? []).flatMap((pair) =>
          pair.leftId && pair.rightId ? [{ leftId: pair.leftId, rightId: pair.rightId }] : [],
        ),
      };
    case T.ORDERING:
      return stored.orderedIds?.length ? { ...response, orderedIds: [...stored.orderedIds] } : response;
  }
}

/** The answer to send: only its type's part, and `{}` (which clears it) when nothing is chosen. */
export function toAnswerResponse(type: AttemptQuestionType, response: RuntimeResponse): AnswerResponse {
  switch (type) {
    case T.SINGLE_CHOICE:
    case T.MULTIPLE_CHOICE:
      return response.selectedOptionIds.length ? { optionIds: [...response.selectedOptionIds] } : {};
    case T.TRUE_FALSE: {
      const picked = response.selectedOptionIds[0];
      return picked === undefined ? {} : { value: picked === TRUE_OPTION.id };
    }
    case T.TRUE_FALSE_GROUP:
      return response.statementAnswers?.length
        ? { statementAnswers: response.statementAnswers.map((answer) => ({ ...answer })) }
        : {};
    case T.SHORT_ANSWER:
    case T.ESSAY:
      return response.text.trim() ? { text: response.text } : {};
    case T.PAIR:
      return response.pairs?.length ? { pairs: response.pairs.map((pair) => ({ ...pair })) } : {};
    case T.ORDERING:
      return response.orderedIds?.length ? { orderedIds: [...response.orderedIds] } : {};
  }
}

export const isAnswered = (type: AttemptQuestionType, response: RuntimeResponse) =>
  Object.keys(toAnswerResponse(type, response)).length > 0;
