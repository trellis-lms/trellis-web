export const GRADING_ACTIONS = { RECORD: "recordGrade" } as const;
export const GRADING_FILTERS = {
  ALL: "all",
  WAITING: "waiting",
  GRADED: "graded",
} as const;
export const GRADING_ERRORS = {
  SCORES: "gradingScores",
  REASON: "gradingReason",
  CONFIRM: "gradingConfirm",
  GRAPH: "gradingGraph",
} as const;
export const GRADING_MIN_SCORE = 0;
export const GRADING_MANUAL_ASSESSMENT_ID = "chinese-manual-writing";
export const GRADING_AUTHOR = "Noor Ali";
