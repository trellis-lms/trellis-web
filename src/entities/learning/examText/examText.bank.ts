import { QUESTION_DIFFICULTIES, QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { validateQuestionPayload } from "@/entities/learning/assessment/question.validation";
import type { QuestionPayload } from "@/entities/learning/assessment/question.types";
import { EXAM_BANK_ISSUES, EXAM_QUESTION_TYPES as Q } from "./examText.constants";
import type { ExamBankIssueCode, ExamBankIssue, ExamBankMapping, ExamQuestion } from "./examText.types";

function choicePayload(question: ExamQuestion, kind: QuestionPayload["kind"]) {
  const correct = question.choices.filter((choice) => choice.isCorrect).map((choice) => choice.letter);
  return {
    kind,
    options: question.choices.map((choice) => ({ id: choice.letter, text: choice.text.trim() })),
    correctOptionId: correct[0] ?? "",
    correctOptionIds: kind === QUESTION_KINDS.MULTI_CHOICE ? correct : undefined,
    acceptedAnswers: [],
  };
}

/**
 * The bank has no "several statements, each true or false" kind (its true/false kind is one
 * statement with exactly two options), so a statement set is stored as a multiple-choice question
 * marked as a set, whose correct options are the true statements.
 */
function answerShape(question: ExamQuestion) {
  switch (question.type) {
    case Q.SINGLE:
      return choicePayload(question, QUESTION_KINDS.SINGLE_CHOICE);
    case Q.MULTIPLE:
      return choicePayload(question, QUESTION_KINDS.MULTI_CHOICE);
    case Q.TRUE_FALSE:
      return { ...choicePayload(question, QUESTION_KINDS.MULTI_CHOICE), statementGroup: true };
    case Q.FILL_BLANK:
      return {
        kind: QUESTION_KINDS.SHORT_ANSWER,
        options: [],
        correctOptionId: "",
        correctOptionIds: undefined,
        acceptedAnswers: [(question.answer ?? "").trim()],
      };
    case Q.ESSAY:
      return {
        kind: QUESTION_KINDS.ESSAY,
        options: [],
        correctOptionId: "",
        correctOptionIds: undefined,
        acceptedAnswers: [],
        manualGrading: true,
      };
    default:
      return null;
  }
}

export function examQuestionToPayload(question: ExamQuestion, subject: string): QuestionPayload | null {
  const shape = answerShape(question);
  if (!shape) return null;
  return {
    ...shape,
    prompt: question.prompt.trim(),
    points: question.points,
    difficulty: QUESTION_DIFFICULTIES.MEDIUM,
    subject,
    rationale: question.explanation?.trim() ?? "",
  };
}

/**
 * Maps every question and reports the ones the bank cannot take, instead of dropping them: a
 * question the parser flagged, a type with no bank kind, or a payload the bank would refuse.
 */
export function mapExamToBank(questions: readonly ExamQuestion[], subject: string): ExamBankMapping {
  const items: ExamBankMapping["items"] = [];
  const issues: ExamBankIssue[] = [];
  for (const question of questions) {
    const payload = examQuestionToPayload(question, subject);
    const code: ExamBankIssueCode | null = !payload
      ? EXAM_BANK_ISSUES.UNSUPPORTED
      : question.issues.length || validateQuestionPayload(payload) !== null
        ? EXAM_BANK_ISSUES.INVALID
        : null;
    if (code) issues.push({ questionKey: question.key, number: question.index + 1, code });
    else if (payload) items.push({ question, payload });
  }
  return { items, issues };
}
