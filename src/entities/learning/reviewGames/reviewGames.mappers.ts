import { EXAM_QUESTION_TYPES as Q } from "@/entities/learning/examText/examText.constants";
import type { ExamFlashcard } from "@/entities/learning/examText/examText.flashcards";
import {
  QUIZ_KINDS,
  TRUTH,
  type QuizReply,
  type RaceVerdict,
} from "@/entities/learning/examText/examText.games";
import type { components } from "@/shared/api/generated/openapi";
import { REVIEW_RESULTS } from "./reviewGames.constants";
import type {
  ReviewCard,
  ReviewCheck,
  ReviewCheckBody,
  ReviewDeck,
  ReviewGameDeckWire,
  ReviewItem,
  ReviewQuestion,
  ReviewRunBody,
} from "./reviewGames.types";

type WireQuestion = components["schemas"]["ReviewGameQuestionView"];
/** The words for the two sides of a true/false question, which the server leaves unnamed. */
export type TruthLabels = Record<(typeof TRUTH)[keyof typeof TRUTH], string>;

const CHOICE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const letterAt = (slot: number) => CHOICE_LETTERS[slot] ?? `${slot + 1}`;

/** The kinds the games take, as the card and the picker name them. */
const TYPES: Partial<Record<WireQuestion["kind"], ExamFlashcard["type"]>> = {
  SINGLE: Q.SINGLE,
  MULTIPLE: Q.MULTIPLE,
  TRUE_FALSE: Q.TRUE_FALSE,
  STATEMENTS: Q.TRUE_FALSE,
  FILL_BLANK: Q.FILL_BLANK,
};

function toCard(wire: WireQuestion, type: ExamFlashcard["type"], truth: TruthLabels): ReviewCard {
  const { question } = wire;
  const isTruth = wire.kind === "TRUE_FALSE";
  return {
    key: wire.id,
    number: wire.number,
    section: null,
    // One true/false question flips to the right side of the two, not to a list of statements.
    type: isTruth ? Q.SINGLE : type,
    prompt: question.prompt,
    choices: question.options.map((option, slot) => ({
      letter: letterAt(slot),
      text: isTruth ? (option.id === TRUTH.TRUE ? truth.true : truth.false) : option.text,
      isCorrect: false,
    })),
    choiceIds: question.options.map((option) => option.id),
    answer: null,
    explanation: question.explanation ?? null,
  };
}

/** The card with the key the server gave; before that it shows neither key nor explanation. */
export function revealCard(card: ReviewCard, check: ReviewCheck | undefined): ExamFlashcard {
  if (!check) return { ...card, explanation: null };
  return {
    ...card,
    choices: card.choices.map((choice, slot) => ({
      ...choice,
      isCorrect: check.correctChoiceIds.includes(card.choiceIds[slot] ?? ""),
    })),
    answer: check.answer ?? null,
  };
}

/** One race reply as the server takes it, to check it and to report it in the run. */
export function reviewReplyBody(item: ReviewItem, reply: QuizReply): ReviewCheckBody {
  if (item.kind === QUIZ_KINDS.TEXT) return { typed: reply.typed ?? "" };
  return {
    ...(item.statementId ? { statementId: item.statementId } : {}),
    choiceIds: reply.optionId === null ? [] : [reply.optionId],
  };
}

export function reviewVerdict({ mark, correctChoiceIds, answer }: ReviewCheck): RaceVerdict {
  return { isCorrect: mark === "CORRECT", rightOptionIds: correctChoiceIds, answer: answer ?? null };
}

export function reviewRunAnswers(
  replies: readonly (QuizReply & { item: ReviewItem })[],
): ReviewRunBody["answers"] {
  return replies.map(({ item, ...reply }) => ({
    questionId: item.questionKey,
    ...reviewReplyBody(item, reply),
  }));
}

function toItems(wire: WireQuestion): ReviewItem[] {
  const { question } = wire;
  const base = {
    key: wire.id,
    questionKey: wire.id,
    number: wire.number,
    prompt: question.prompt,
    statement: null,
    answer: null,
  };
  const truthOptions = [
    { id: TRUTH.TRUE, text: "" },
    { id: TRUTH.FALSE, text: "" },
  ];
  if (wire.kind === "SINGLE") return [{ ...base, kind: QUIZ_KINDS.CHOICE, options: question.options }];
  if (wire.kind === "TRUE_FALSE") return [{ ...base, kind: QUIZ_KINDS.TRUTH, options: truthOptions }];
  if (wire.kind === "STATEMENTS")
    return question.options.map((statement) => ({
      ...base,
      key: `${wire.id}:${statement.id}`,
      kind: QUIZ_KINDS.TRUTH,
      statementId: statement.id,
      statement: statement.text,
      options: truthOptions,
    }));
  if (wire.kind === "FILL_BLANK") return [{ ...base, kind: QUIZ_KINDS.TEXT, options: [] }];
  return [];
}

export function toDeck(wire: ReviewGameDeckWire, truth: TruthLabels): ReviewDeck {
  const playable = wire.questions.flatMap((question) => {
    const type = TYPES[question.kind];
    return type ? [{ question, type }] : [];
  });
  const items = playable.flatMap(({ question }) => toItems(question));
  const inRace = new Set(items.map((item) => item.questionKey));
  return {
    items,
    cards: playable.map(({ question, type }) => toCard(question, type, truth)),
    questions: playable.map(({ question, type }): ReviewQuestion => ({
      key: question.id,
      number: question.number,
      prompt: question.question.prompt,
      type,
      result: question.correct ? REVIEW_RESULTS.RIGHT : REVIEW_RESULTS.WRONG,
      inRace: inRace.has(question.id),
    })),
  };
}
