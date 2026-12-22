import { REVIEW_RATINGS } from "@/entities/learning/review/review.constants";
import type { ReviewRating } from "@/entities/learning/review/review.types";
import { EXERCISE_OUTCOMES } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { ExerciseOutcome } from "@/entities/learning/videoPractice/videoPractice.types";

/** Digit keys 1–4 rate the card, in the order of the buttons. */
export const RATING_KEYS: Readonly<Record<string, ReviewRating>> = {
  "1": REVIEW_RATINGS.AGAIN,
  "2": REVIEW_RATINGS.HARD,
  "3": REVIEW_RATINGS.GOOD,
  "4": REVIEW_RATINGS.EASY,
};
export const RATING_ORDER: readonly ReviewRating[] = [
  REVIEW_RATINGS.AGAIN,
  REVIEW_RATINGS.HARD,
  REVIEW_RATINGS.GOOD,
  REVIEW_RATINGS.EASY,
];
/** A sentence was checked, so the learner only chooses where the check leaves room. */
const OUTCOME_RATINGS: Record<ExerciseOutcome, readonly ReviewRating[]> = {
  [EXERCISE_OUTCOMES.MISSED]: [REVIEW_RATINGS.AGAIN],
  [EXERCISE_OUTCOMES.SHAKY]: [REVIEW_RATINGS.HARD],
  [EXERCISE_OUTCOMES.FINE]: [REVIEW_RATINGS.GOOD, REVIEW_RATINGS.EASY],
};
/** Looking at the answer without giving one counts as not knowing it. */
const GAVE_UP_RATINGS: readonly ReviewRating[] = [REVIEW_RATINGS.AGAIN];

export function sentenceRatings(outcome: ExerciseOutcome | null): readonly ReviewRating[] {
  return outcome ? OUTCOME_RATINGS[outcome] : GAVE_UP_RATINGS;
}
export const KEYS = { REVEAL: " ", UNDO: "z" } as const;
/** An answer that took longer than this was a break, not thinking time; counting it would skew the average. */
export const MAX_ANSWER_MS = 5 * 60 * 1000;
export const BLANK = "_____";

/** The answer buttons stay under the thumb on a phone and belong to the card on a larger screen. */
export const SESSION_ACTIONS_CLASSES =
  "fixed inset-x-0 bottom-0 z-sticky border-t border-border bg-surface p-3 md:static md:z-base md:border-t-0 md:bg-transparent md:p-0";
