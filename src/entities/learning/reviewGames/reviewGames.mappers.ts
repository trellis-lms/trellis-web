import { EXAM_QUESTION_TYPES as Q } from "@/entities/learning/examText/examText.constants";
import type { ExamFlashcard } from "@/entities/learning/examText/examText.flashcards";
import { QUIZ_KINDS, TRUTH } from "@/entities/learning/examText/examText.games";
import type { components } from "@/shared/api/generated/openapi";
import { REVIEW_RESULTS } from "./reviewGames.constants";
import type { ReviewDeck, ReviewGameDeckWire, ReviewItem, ReviewQuestion } from "./reviewGames.types";

type WireQuestion = components["schemas"]["ReviewGameQuestionView"];
/** The words for the two sides of a true/false question, which the server leaves unnamed. */
export type TruthLabels = Record<(typeof TRUTH)[keyof typeof TRUTH], string>;

const CHOICE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const ACCEPTED_SEPARATOR = " / ";

const letterAt = (slot: number) => CHOICE_LETTERS[slot] ?? `${slot + 1}`;

/** The kinds the games take, as the card and the picker name them. */
const TYPES: Partial<Record<WireQuestion["kind"], ExamFlashcard["type"]>> = {
  SINGLE: Q.SINGLE,
  MULTIPLE: Q.MULTIPLE,
  TRUE_FALSE: Q.TRUE_FALSE,
  STATEMENTS: Q.TRUE_FALSE,
  FILL_BLANK: Q.FILL_BLANK,
};

function toCard(wire: WireQuestion, type: ExamFlashcard["type"], truth: TruthLabels): ExamFlashcard {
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
      isCorrect: option.correct,
    })),
    answer: wire.kind === "FILL_BLANK" ? question.accepted.join(ACCEPTED_SEPARATOR) : null,
    explanation: question.explanation ?? null,
  };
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
  const truthOptions = (isTrue: boolean) => [
    { id: TRUTH.TRUE, text: "", isCorrect: isTrue },
    { id: TRUTH.FALSE, text: "", isCorrect: !isTrue },
  ];
  if (wire.kind === "SINGLE")
    return [
      {
        ...base,
        kind: QUIZ_KINDS.CHOICE,
        options: question.options.map((option, slot) => ({
          id: letterAt(slot),
          text: option.text,
          isCorrect: option.correct,
        })),
      },
    ];
  if (wire.kind === "TRUE_FALSE")
    return [
      {
        ...base,
        kind: QUIZ_KINDS.TRUTH,
        options: truthOptions(question.options.some((option) => option.id === TRUTH.TRUE && option.correct)),
      },
    ];
  if (wire.kind === "STATEMENTS")
    return question.options.map((statement) => ({
      ...base,
      key: `${wire.id}:${statement.id}`,
      kind: QUIZ_KINDS.TRUTH,
      statement: statement.text,
      options: truthOptions(statement.correct),
    }));
  if (wire.kind === "FILL_BLANK" && question.accepted.length)
    return [
      {
        ...base,
        kind: QUIZ_KINDS.TEXT,
        options: [],
        answer: question.accepted[0] ?? null,
        accepted: question.accepted,
      },
    ];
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
