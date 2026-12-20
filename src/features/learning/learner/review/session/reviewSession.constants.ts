import { REVIEW_RATINGS } from "@/entities/learning/review/review.constants";
import type { ReviewRating } from "@/entities/learning/review/review.types";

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
export const KEYS = { REVEAL: " ", UNDO: "z" } as const;
/** An answer that took longer than this was a break, not thinking time; counting it would skew the average. */
export const MAX_ANSWER_MS = 5 * 60 * 1000;
export const PARTS_OF_SPEECH = ["noun", "verb", "adj", "adv"] as const;
export type PartOfSpeech = (typeof PARTS_OF_SPEECH)[number];
export const isPartOfSpeech = (value: string): value is PartOfSpeech =>
  (PARTS_OF_SPEECH as readonly string[]).includes(value);
export const BLANK = "_____";
