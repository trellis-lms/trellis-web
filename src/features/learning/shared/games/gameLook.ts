import { Circle, Heart, Square, Star } from "@/ui/icons/lucide";

/**
 * Each answer slot keeps one colour and one shape in every game, so a learner recognises "the red
 * heart" on the board and on a phone without reading the text again.
 */
export const ANSWER_TILES = [
  { icon: Heart, idle: "border-danger bg-tint-rose", mark: "bg-danger text-on-danger" },
  { icon: Circle, idle: "border-info bg-info-subtle", mark: "bg-info text-on-brand" },
  { icon: Square, idle: "border-warning bg-tint-amber", mark: "bg-warning text-on-brand" },
  { icon: Star, idle: "border-success bg-tint-mint", mark: "bg-success text-on-brand" },
] as const;

export function answerTile(slot: number) {
  return ANSWER_TILES[slot % ANSWER_TILES.length] ?? ANSWER_TILES[0];
}

/** Message keys of the true and false answers, shared with the question card. */
export const TRUTH_LABEL = ["true", "false"] as const;

/** Colour pairs (surface + ink) for stat tiles and timers; class names, kept out of the markup. */
export const GAME_TONES = {
  ON_BRAND: "text-on-brand",
  BRAND_TRACK: "stroke-brand-hover",
  INFO: "bg-info-subtle text-info",
  SUCCESS: "bg-tint-mint text-success",
  WARNING: "bg-tint-amber text-warning",
  BRAND: "bg-surface-sunken text-fg-brand",
  TIMER_CALM: "text-warning",
  TIMER_HURRY: "text-danger",
  BAR_CALM: "bg-brand",
  BAR_HURRY: "bg-danger",
  INK_SUCCESS: "text-success",
  INK_INFO: "text-info",
  INK_WARNING: "text-warning",
  INK_BRAND: "text-fg-brand",
} as const;

/** Rank names by level; levels past the last keep the last one. */
export const RANK_KEYS = ["r1", "r2", "r3", "r4", "r5"] as const;
