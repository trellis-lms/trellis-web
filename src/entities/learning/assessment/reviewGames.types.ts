import type { ExamFlashcard } from "@/entities/learning/examText/examText.flashcards";
import type { QuizItem } from "@/entities/learning/examText/examText.games";
import type { ReviewPick, ReviewResult } from "./reviewGames.constants";

/** One playable question as the picker lists it, with how the student did on it in the paper. */
export type ReviewQuestion = {
  key: string;
  number: number;
  prompt: string;
  type: ExamFlashcard["type"];
  /** `null` when the release shows no points for it. */
  result: ReviewResult | null;
  /** Whether the timed race can ask it (multiple-answer questions are cards only). */
  inRace: boolean;
};

/** One released paper the student can replay: the questions whose keys the release rules show. */
export type ExamReviewDeck = {
  roundId: string;
  attemptId: string;
  name: string;
  className?: string;
  /** Items the timed race can ask: single answer, true/false and typed answers. */
  items: QuizItem[];
  /** Every revealed question as a card, multiple-answer ones included. */
  cards: ExamFlashcard[];
  /** The cards in paper order, for choosing what to practise. */
  questions: ReviewQuestion[];
  /** Questions whose key the release keeps hidden (a wrong answer under "hide incorrect answers"). */
  withheld: number;
};

/** One finished timed race, kept so the student sees a best score per paper across visits. */
export type ReviewGameRun = {
  /** The client's id for this run, so a retried request records it once. */
  id: string;
  learnerId: string;
  roundId: string;
  attemptId: string;
  score: number;
  playedAt: string;
};

export type ReviewGameRunCommand = {
  clientRunId: string;
  roundId: string;
  score: number;
};

/** What a student chose to practise from one paper; `custom` matters only for the custom pick. */
export type ReviewSelection = { pick: ReviewPick; custom: ReadonlySet<string> };
