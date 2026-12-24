import { VIDEO_EXERCISE_KINDS } from "@/entities/learning/videoPractice/exerciseRegistry";
import { FULL_SCORE } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import type { PracticeAnswerBody } from "../videoStudy.api";
import { PRACTICE_SELF_RATINGS, SELF_RATINGS, type SelfRating } from "../videoStudy.constants";

/** A self-rating as a score, so it sits on the same 0..100 scale as the typed exercises. */
const RATING_SCORES: Record<SelfRating, number> = {
  [SELF_RATINGS.HARD]: 30,
  [SELF_RATINGS.OK]: 70,
  [SELF_RATINGS.GOOD]: FULL_SCORE,
};

const WIRE_SELF_RATINGS: Record<SelfRating, NonNullable<PracticeAnswerBody["selfRating"]>> = {
  [SELF_RATINGS.HARD]: PRACTICE_SELF_RATINGS.HARD,
  [SELF_RATINGS.OK]: PRACTICE_SELF_RATINGS.OK,
  [SELF_RATINGS.GOOD]: PRACTICE_SELF_RATINGS.GOOD,
};

/** The part of an answer body an exercise result decides; null for an exercise the server does not keep. */
export function practiceAnswerFields(
  result: ExerciseResult,
): Pick<
  PracticeAnswerBody,
  "kind" | "answers" | "correctCount" | "totalCount" | "score" | "selfRating"
> | null {
  const { wireKind } = VIDEO_EXERCISE_KINDS[result.kind];
  if (!wireKind) return null;
  return {
    kind: wireKind,
    answers: result.selfRating ? [result.selfRating] : [...result.typed],
    correctCount: result.correctCount,
    totalCount: result.totalCount,
    score: result.score ?? RATING_SCORES[result.selfRating ?? SELF_RATINGS.HARD],
    // The server grades a self-rated kind by this rating, and refuses one on a typed kind.
    ...(result.selfRating ? { selfRating: WIRE_SELF_RATINGS[result.selfRating] } : {}),
  };
}
