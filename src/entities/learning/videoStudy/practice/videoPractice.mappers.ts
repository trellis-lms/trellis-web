import type { components } from "@/shared/api/generated/openapi";
import { PRACTICE_EXERCISE_KINDS, SELF_RATINGS, type SelfRating } from "../videoStudy.constants";

/** An answer of the history as the backend sends it. */
export type WirePracticeEntry = components["schemas"]["PracticeHistoryEntryView"];

/** A self-rated exercise has no score: the number the wire carries for it must never be shown. */
export type PracticeResult =
  { isSelfRated: true; rating: SelfRating | null } | { isSelfRated: false; score: number };

export type PracticeEntry = Omit<WirePracticeEntry, "score"> & { result: PracticeResult };

const SELF_RATED_KINDS: ReadonlySet<WirePracticeEntry["kind"]> = new Set([
  PRACTICE_EXERCISE_KINDS.SHADOWING,
  PRACTICE_EXERCISE_KINDS.LISTEN_REPEAT,
]);

const isSelfRating = (value: string | undefined): value is SelfRating =>
  Object.values<string>(SELF_RATINGS).includes(value ?? "");

export function toPracticeEntry({ score, ...entry }: WirePracticeEntry): PracticeEntry {
  if (!SELF_RATED_KINDS.has(entry.kind)) return { ...entry, result: { isSelfRated: false, score } };
  // The history has no rating field: both writers (self-study and video lessons) store it as the answer.
  const [answer] = entry.answers;
  return { ...entry, result: { isSelfRated: true, rating: isSelfRating(answer) ? answer : null } };
}
