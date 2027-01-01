import type { PaperQuestion, RuntimeResponse } from "@/entities/learning/assessment/assessmentRuntime.types";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { MOCK_KINDS } from "./mockExam.constants";
import type { MockAnswersBody, MockExam, MockExamAnswer, MockExamQuestion } from "./mockExam.types";

const PAPER_KINDS = {
  [MOCK_KINDS.SINGLE]: QUESTION_KINDS.SINGLE_CHOICE,
  [MOCK_KINDS.MULTIPLE]: QUESTION_KINDS.MULTI_CHOICE,
  [MOCK_KINDS.STATEMENTS]: QUESTION_KINDS.MULTI_CHOICE,
  [MOCK_KINDS.FILL_BLANK]: QUESTION_KINDS.SHORT_ANSWER,
  [MOCK_KINDS.ESSAY]: QUESTION_KINDS.ESSAY,
} as const;

type PaperKind = keyof typeof PAPER_KINDS;

/** The question as the paper draws it; a set's question is never one of the other kinds. */
export function toPaperQuestion(question: MockExamQuestion): PaperQuestion {
  const entries = question.choices.map(({ id, text }) => ({ id, text }));
  const isStatements = question.kind === MOCK_KINDS.STATEMENTS;
  return {
    revisionId: question.id,
    kind: PAPER_KINDS[question.kind as PaperKind] ?? QUESTION_KINDS.ESSAY,
    prompt: question.prompt,
    options: isStatements ? [] : entries,
    statements: isStatements ? entries : undefined,
  };
}

export function toResponse(questionId: string, answer: MockExamAnswer | undefined): RuntimeResponse {
  return {
    revisionId: questionId,
    selectedOptionIds: answer?.choiceIds ?? [],
    text: answer?.text ?? "",
    statementAnswers: (answer?.statements ?? []).map(({ choiceId, value }) => ({
      statementId: choiceId,
      value,
    })),
  };
}

export const isAnswered = (response: RuntimeResponse) =>
  response.selectedOptionIds.length > 0 ||
  response.text.trim().length > 0 ||
  (response.statementAnswers?.length ?? 0) > 0;

/** The whole of the answers, as the server takes them; untouched questions are left out. */
export function toAnswersBody(responses: readonly RuntimeResponse[]): MockAnswersBody {
  return {
    answers: responses.filter(isAnswered).map((response) => ({
      questionId: response.revisionId,
      choiceIds: response.selectedOptionIds,
      statements: (response.statementAnswers ?? []).map(({ statementId, value }) => ({
        choiceId: statementId,
        value,
      })),
      text: response.text,
    })),
  };
}

export function responsesOf(exam: MockExam): RuntimeResponse[] {
  const saved = new Map(exam.answers.map((answer) => [answer.questionId, answer]));
  return exam.questions.map((question) => toResponse(question.id, saved.get(question.id)));
}
