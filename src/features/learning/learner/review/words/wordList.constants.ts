import { REVIEW_STATES } from "@/entities/learning/review/review.constants";
import type { ReviewState } from "@/entities/learning/review/review.types";

export const WORD_PAGE_SIZE = 10;
export const WORD_TABLE_BREAKPOINT = "md";

/** The columns of the desktop table, as the keys of `WordRow`. */
export const WORD_COLUMNS = {
  SELECT: "select",
  WORD: "word",
  MEANING: "meaning",
  DECK: "deck",
  STATE: "state",
  DUE: "due",
  INTERVAL: "interval",
  LAPSES: "lapses",
} as const;
export const WORD_ROW_ID = "id";
export const WORD_MIN_WIDTH = 100;
export const MEANING_MIN_WIDTH = 120;
export const DECK_MIN_WIDTH = 120;
// Fixed widths for the short columns: every proportional column keeps a 120px floor in Astryx's
// Table, so eight proportional columns overflowed a desktop page.
export const STATE_COLUMN_WIDTH = 110;
export const DUE_COLUMN_WIDTH = 130;
export const INTERVAL_COLUMN_WIDTH = 130;
export const LAPSES_COLUMN_WIDTH = 130;
export const SELECT_COLUMN_WIDTH = 44;
export const CONFIRM_DIALOG_WIDTH = 420;

/** Card states are categories of progress, so they take Badge's tinted colours. */
export const STATE_BADGES: Record<ReviewState, "blue" | "orange" | "green" | "red" | "neutral"> = {
  [REVIEW_STATES.NEW]: "blue",
  [REVIEW_STATES.LEARNING]: "orange",
  [REVIEW_STATES.REVIEW]: "green",
  [REVIEW_STATES.RELEARNING]: "red",
  [REVIEW_STATES.SUSPENDED]: "neutral",
};

export const STATE_ORDER: readonly ReviewState[] = [
  REVIEW_STATES.NEW,
  REVIEW_STATES.LEARNING,
  REVIEW_STATES.REVIEW,
  REVIEW_STATES.RELEARNING,
  REVIEW_STATES.SUSPENDED,
];
