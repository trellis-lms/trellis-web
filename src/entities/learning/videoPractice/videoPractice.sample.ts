import { PRACTICE_OUTCOMES } from "../videoStudy/videoStudy.constants";
import type { ExerciseGrading, TypedAnswer } from "./videoPractice.types";

const FULL_SCORE = 100;
const WORD_GAP = /\s+/;

/** The server marks typed answers, so sample data gives every one the same full marking. */
export function sampleGrading(answer: TypedAnswer): ExerciseGrading {
  const blanks =
    answer.kind === "cloze"
      ? answer.blanks.map(({ typed }, position) => ({
          position,
          expected: typed,
          correct: true,
          accentSlip: false,
        }))
      : [];
  const total = blanks.length || 1;
  return {
    score: FULL_SCORE,
    correctCount: total,
    totalCount: total,
    outcome: PRACTICE_OUTCOMES.FINE,
    blanks,
    ...(answer.kind === "dictation"
      ? {
          dictation: {
            accuracy: FULL_SCORE,
            tokens: answer.typed
              .trim()
              .split(WORD_GAP)
              .map((text) => ({ text, state: "CORRECT" as const })),
          },
        }
      : {}),
  };
}
