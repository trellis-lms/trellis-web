import { BOOLEAN_OPTIONS, QUESTION_MIN_OPTIONS } from "@/entities/learning/assessment/question.constants";
import type { QuestionPayload } from "@/entities/learning/assessment/question.types";
import { COURSE_LANGUAGES } from "@/entities/learning/learning.constants";
import { QUESTION_DIFFICULTIES, QUESTION_KINDS as K } from "@/entities/learning/studio/studio.constants";
import type {
  ExamView,
  QuestionDifficultyCode,
  QuestionRequest,
  QuestionType,
  QuestionView,
} from "./questionBank.types";

const DIFFICULTY_CODES: Record<QuestionPayload["difficulty"], QuestionDifficultyCode> = {
  [QUESTION_DIFFICULTIES.EASY]: "EASY",
  [QUESTION_DIFFICULTIES.MEDIUM]: "MEDIUM",
  [QUESTION_DIFFICULTIES.HARD]: "HARD",
};

export const toDifficultyCode = (value: QuestionPayload["difficulty"]) => DIFFICULTY_CODES[value];

export const difficultyOf = (code: QuestionDifficultyCode | undefined): QuestionPayload["difficulty"] =>
  Object.values(QUESTION_DIFFICULTIES).find((value) => DIFFICULTY_CODES[value] === code) ??
  QUESTION_DIFFICULTIES.MEDIUM;

export const QUESTION_TYPES: Record<QuestionPayload["kind"], QuestionType> = {
  [K.SINGLE_CHOICE]: "SINGLE_CHOICE",
  [K.MULTI_CHOICE]: "MULTIPLE_CHOICE",
  [K.TRUE_FALSE]: "TRUE_FALSE",
  [K.SHORT_ANSWER]: "SHORT_ANSWER",
  [K.MATCHING]: "PAIR",
  [K.ORDERING]: "ORDERING",
  [K.ESSAY]: "ESSAY",
};

/** The statement-group type is a `multiChoice` with a flag, so every other kind maps one to one. */
export const questionTypeOf = (payload: QuestionPayload): QuestionType =>
  payload.statementGroup ? "TRUE_FALSE_GROUP" : QUESTION_TYPES[payload.kind];

const entries = (list: readonly { id?: string; text?: string }[] | undefined) =>
  (list ?? []).map((entry) => ({ id: entry.id ?? "", text: entry.text ?? "" }));

/**
 * The backend stores ordering items and the right side of matching in a neutral order, so the
 * answer is not readable from them; the author's arrangement is rebuilt here from the key.
 */
const inOrder = <Entry extends { id: string }>(list: readonly Entry[], ids: readonly string[]) =>
  ids.flatMap((id) => list.find((entry) => entry.id === id) ?? []);

const booleanId = (value: boolean) => BOOLEAN_OPTIONS[value ? 0 : 1]?.id ?? "";

/** A saved question in the shape the authoring form and the paper views already read. */
export function toPayload(view: QuestionView): QuestionPayload {
  const { content, answerKey: key } = view;
  const base: QuestionPayload = {
    prompt: view.prompt,
    kind: K.SINGLE_CHOICE,
    points: 1,
    difficulty: difficultyOf(view.difficulty),
    subject: view.subject ?? "",
    topic: view.topic ?? "",
    language: Object.values(COURSE_LANGUAGES).find((value) => value === view.language),
    options: [],
    correctOptionId: "",
    acceptedAnswers: [],
    rationale: view.explanation ?? "",
  };
  const correct = key.correctOptionIds ?? [];

  switch (view.type) {
    case "SINGLE_CHOICE":
      return { ...base, options: entries(content.options), correctOptionId: correct[0] ?? "" };
    case "MULTIPLE_CHOICE":
      return { ...base, kind: K.MULTI_CHOICE, options: entries(content.options), correctOptionIds: correct };
    case "TRUE_FALSE_GROUP":
      return {
        ...base,
        kind: K.MULTI_CHOICE,
        statementGroup: true,
        options: entries(content.statements),
        correctOptionIds: (key.statementAnswers ?? [])
          .filter((answer) => answer.statementIsTrue)
          .map((answer) => answer.statementId ?? ""),
      };
    case "TRUE_FALSE":
      return {
        ...base,
        kind: K.TRUE_FALSE,
        options: BOOLEAN_OPTIONS.map((option) => ({ ...option })),
        correctOptionId: booleanId(key.correct ?? false),
      };
    case "SHORT_ANSWER":
      return { ...base, kind: K.SHORT_ANSWER, acceptedAnswers: key.acceptedAnswers ?? [] };
    case "PAIR": {
      const left = entries(content.leftEntries);
      const answer = (key.pairs ?? []).map((pair) => ({
        leftId: pair.leftId ?? "",
        rightId: pair.rightId ?? "",
      }));
      const partners = left.map((entry) => answer.find((pair) => pair.leftId === entry.id)?.rightId ?? "");
      return {
        ...base,
        kind: K.MATCHING,
        matching: { left, right: inOrder(entries(content.rightEntries), partners), answer },
      };
    }
    case "ORDERING": {
      const answer = key.order ?? [];
      return {
        ...base,
        kind: K.ORDERING,
        ordering: { items: inOrder(entries(content.items), answer), answer },
      };
    }
    case "ESSAY":
      return { ...base, kind: K.ESSAY, manualGrading: true };
  }
}

function contentAndKey(payload: QuestionPayload): Pick<QuestionRequest, "content" | "answerKey"> {
  const type = questionTypeOf(payload);
  const options = payload.options.map((option) => ({ id: option.id, text: option.text }));

  switch (type) {
    case "SINGLE_CHOICE":
      return {
        content: { options },
        answerKey: { correctOptionIds: [payload.correctOptionId].filter(Boolean) },
      };
    case "MULTIPLE_CHOICE":
      return { content: { options }, answerKey: { correctOptionIds: payload.correctOptionIds ?? [] } };
    case "TRUE_FALSE_GROUP":
      return {
        content: { statements: options },
        answerKey: {
          statementAnswers: options.map((option) => ({
            statementId: option.id,
            statementIsTrue: payload.correctOptionIds?.includes(option.id) ?? false,
          })),
        },
      };
    case "TRUE_FALSE":
      return {
        content: {},
        answerKey: payload.correctOptionId ? { correct: payload.correctOptionId === booleanId(true) } : {},
      };
    case "SHORT_ANSWER":
      return { content: {}, answerKey: { acceptedAnswers: payload.acceptedAnswers } };
    case "PAIR":
      return {
        content: {
          leftEntries: payload.matching?.left ?? [],
          rightEntries: payload.matching?.right ?? [],
        },
        answerKey: { pairs: payload.matching?.answer ?? [] },
      };
    case "ORDERING":
      return {
        content: { items: payload.ordering?.items ?? [] },
        answerKey: { order: payload.ordering?.answer ?? [] },
      };
    case "ESSAY":
      return { content: {}, answerKey: {} };
  }
}

export function toQuestionRequest(payload: QuestionPayload, bankId?: string): QuestionRequest {
  return {
    bankId,
    type: questionTypeOf(payload),
    prompt: payload.prompt,
    ...contentAndKey(payload),
    explanation: payload.rationale.trim() || undefined,
    subject: payload.subject?.trim() || undefined,
    topic: payload.topic?.trim() || undefined,
    difficulty: toDifficultyCode(payload.difficulty),
    language: payload.language,
  };
}

/** A new option list starts with the fewest the backend accepts. */
export const blankOptions = () =>
  Array.from({ length: QUESTION_MIN_OPTIONS }, (_, index) => ({ id: `option-${index + 1}`, text: "" }));

/** Whether an exam has a set of true/false statements, which a round may mark in parts. */
export const hasStatementGroup = (exam: ExamView) =>
  exam.sections.some((section) => section.items.some((item) => item.question.type === "TRUE_FALSE_GROUP"));
