import { scoreUnits, sumScorePoints } from "@/entities/learning/assessment/scoring";
import { GRADING_ERRORS, GRADING_MIN_SCORE } from "./grading.constants";
import type { GradingDraft, GradingRubric, GradingError } from "./grading.types";
export function validateGradingScores(rubric: GradingRubric, draft: GradingDraft): GradingError | null {
  if (
    !rubric.criteria.length ||
    Object.keys(draft.scores).length !== rubric.criteria.length ||
    rubric.criteria.some((item) => {
      const score = draft.scores[item.id];
      return (
        score === undefined ||
        !score.trim() ||
        scoreUnits(Number(score)) === null ||
        Number(score) < GRADING_MIN_SCORE ||
        Number(score) > item.max
      );
    })
  )
    return GRADING_ERRORS.SCORES;
  return null;
}
export function gradingDraftTotal(rubric: GradingRubric, draft: GradingDraft): number | null {
  return validateGradingScores(rubric, draft)
    ? null
    : sumScorePoints(rubric.criteria.map((item) => Number(draft.scores[item.id])));
}
