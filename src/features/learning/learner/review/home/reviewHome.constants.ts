import { REVIEW_RATINGS, STATE_BUCKETS } from "@/entities/learning/review/review.constants";
import type { ReviewRating, StateBucket } from "@/entities/learning/review/review.types";

export const HOME_TABS = { CARDS: "cards", EXAMS: "exams" } as const;
export type HomeTab = (typeof HOME_TABS)[keyof typeof HOME_TABS];

/** Element ids the first-visit guide points at. */
export const GUIDE_TARGETS = {
  DECKS: "review-guide-decks",
  TODAY: "review-guide-today",
  START: "review-guide-start",
  WORDS: "review-guide-words",
} as const;

export const GUIDE_STEP_IDS = ["save", "today", "rate", "words"] as const;
export type GuideStepId = (typeof GUIDE_STEP_IDS)[number];

export const DECK_PAGE_SIZE = 6;
export const DAY_PANEL_PAGE_SIZE = 10;
export const DAY_PANEL_WIDTH = 420;

/** Past days are shaded by how many answers they hold; the number is printed in the cell as well. */
export const ACTIVITY_LEVELS = [
  { max: 0, tone: "bg-surface-sunken text-fg-muted" },
  { max: 9, tone: "bg-info-subtle text-fg" },
  { max: 24, tone: "bg-success-subtle text-fg" },
  { max: Number.POSITIVE_INFINITY, tone: "bg-brand text-on-brand" },
] as const;

export function activityTone(count: number): string {
  return (ACTIVITY_LEVELS.find((level) => count <= level.max) ?? ACTIVITY_LEVELS[0]).tone;
}

/** The bar's segments in order, each with the token that colours it. */
export const BUCKET_TONES: readonly { bucket: StateBucket; tone: string }[] = [
  { bucket: STATE_BUCKETS.NEW, tone: "bg-info" },
  { bucket: STATE_BUCKETS.LEARNING, tone: "bg-warning" },
  { bucket: STATE_BUCKETS.YOUNG, tone: "bg-success-subtle" },
  { bucket: STATE_BUCKETS.MATURE, tone: "bg-success" },
  { bucket: STATE_BUCKETS.SUSPENDED, tone: "bg-border-strong" },
];

export const RATING_ORDER_FOR_DISPLAY: readonly ReviewRating[] = [
  REVIEW_RATINGS.AGAIN,
  REVIEW_RATINGS.HARD,
  REVIEW_RATINGS.GOOD,
  REVIEW_RATINGS.EASY,
];

/** Ratings are categories, not system status, so they use Badge's tinted colours. */
export const RATING_BADGES: Record<ReviewRating, "red" | "orange" | "green" | "blue"> = {
  [REVIEW_RATINGS.AGAIN]: "red",
  [REVIEW_RATINGS.HARD]: "orange",
  [REVIEW_RATINGS.GOOD]: "green",
  [REVIEW_RATINGS.EASY]: "blue",
};

export const PERCENT = 100;
/** The tallest forecast bar fills this share of its column; the rest holds the count above and the day below. */
export const BAR_MAX_SHARE = 0.7;
export const CALENDAR_FIRST_MONDAY = "2024-01-01";
export const CALENDAR_KEYS = {
  LEFT: "ArrowLeft",
  RIGHT: "ArrowRight",
  UP: "ArrowUp",
  DOWN: "ArrowDown",
} as const;
export const DAYS_PER_WEEK = 7;
