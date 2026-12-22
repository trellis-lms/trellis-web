import { EXAM_QUESTION_TYPES as Q } from "./examText.constants";
import type { ExamChoice, ExamDraft, ExamQuestionType } from "./examText.types";

/*
 * An exam doubles as a review deck: each question becomes a card whose front is the question and
 * whose back is its answer key. Questions with issues have no reliable key, so they stay out.
 */

export type ExamFlashcard = {
  key: string;
  number: number;
  section: string | null;
  type: ExamQuestionType;
  prompt: string;
  /** Choices or statements shown on both faces; the back marks which are correct. */
  choices: ExamChoice[];
  answer: string | null;
  explanation: string | null;
};

export function examToFlashcards(draft: ExamDraft): { cards: ExamFlashcard[]; skipped: number } {
  const cards: ExamFlashcard[] = [];
  for (const question of draft.questions) {
    if (question.issues.length || !question.type) continue;
    cards.push({
      key: question.key,
      number: question.index + 1,
      section: draft.sections[question.sectionIndex]?.title ?? null,
      type: question.type,
      prompt: question.prompt,
      choices: question.type === Q.FILL_BLANK || question.type === Q.ESSAY ? [] : question.choices,
      answer: question.answer,
      explanation: question.explanation,
    });
  }
  return { cards, skipped: draft.questions.length - cards.length };
}

/** Fisher–Yates on a copy; `random` is injectable so a caller can make the order repeatable. */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other] as T, copy[index] as T];
  }
  return copy;
}
