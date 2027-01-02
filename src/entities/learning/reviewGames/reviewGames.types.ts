import type { ExamFlashcard } from "@/entities/learning/examText/examText.flashcards";
import type { QuizItem } from "@/entities/learning/examText/examText.games";
import type { components } from "@/shared/api/generated/openapi";
import type { ReviewPick, ReviewResult } from "./reviewGames.constants";

/** A round the student can replay, with its best score in the timed game once there is one. */
export type ReviewGameRow = components["schemas"]["ReviewGameView"];
export type ReviewGamePage = components["schemas"]["ReviewGamePageView"];
export type ReviewGameDeckWire = components["schemas"]["ReviewGameDeckView"];
export type ReviewGameQuery = { q: string; page: number };
export type ReviewCheck = components["schemas"]["PracticeCheckView"];
export type ReviewCheckBody = components["schemas"]["ReviewGameCheckRequest"];
export type ReviewRunBody = components["schemas"]["SaveReviewGameRunRequest"];
export type ReviewRun = components["schemas"]["ReviewGameRunView"];

/** One playable question as the picker lists it, with how the student did on it in the paper. */
export type ReviewQuestion = {
  key: string;
  number: number;
  prompt: string;
  type: ExamFlashcard["type"];
  result: ReviewResult;
  /** Whether the timed race can ask it (multiple-answer questions are cards only). */
  inRace: boolean;
};

/** One thing the race asks; a question of several statements makes one item of each. */
export type ReviewItem = QuizItem;

/** A card of a released paper; `choiceIds` are the server's ids of its choices, in the same order. */
export type ReviewCard = ExamFlashcard & { choiceIds: string[] };

export type ReviewDeck = {
  items: ReviewItem[];
  cards: ReviewCard[];
  /** The cards in paper order, for choosing what to practise. */
  questions: ReviewQuestion[];
};

/** What a student chose to practise from one paper; `custom` matters only for the custom pick. */
export type ReviewSelection = { pick: ReviewPick; custom: ReadonlySet<string> };
