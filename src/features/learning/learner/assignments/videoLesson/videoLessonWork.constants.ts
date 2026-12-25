import { SELF_RATINGS, type SelfRating } from "@/entities/learning/videoStudy/videoStudy.constants";

export const PLAY_ONCE = 1;
/** Between the original and the student's take when they play one after the other. */
export const ALTERNATE_GAP_MS = 400;
export const LESSON_KEYS = { LISTEN: "l", RECORD: "r" } as const;
export const RATING_KEYS: Readonly<Record<string, SelfRating>> = {
  "1": SELF_RATINGS.HARD,
  "2": SELF_RATINGS.OK,
  "3": SELF_RATINGS.GOOD,
};
export const RATING_BADGES = {
  [SELF_RATINGS.HARD]: "error",
  [SELF_RATINGS.OK]: "warning",
  [SELF_RATINGS.GOOD]: "success",
} as const;
export const PANEL_CLASS = "min-w-0 rounded-card border border-border bg-surface";
/**
 * On a phone the one thing to press stays under the thumb while the sentence scrolls; from `lg` the
 * panel is short enough for it to sit at the end of the content.
 */
export const ACTION_BAR_CLASS =
  "sticky bottom-0 z-sticky mt-auto flex flex-col gap-3 rounded-b-card border-t border-border bg-surface p-4 lg:static";

/** The width of the thumb bar on a phone; on wider screens a button only as long as it needs. */
export const MAIN_ACTION_CLASS = "w-full sm:w-auto sm:min-w-56 sm:self-center";
