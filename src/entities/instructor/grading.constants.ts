export const GRADING_ACTIONS = { RECORD: "recordGrade" } as const;
export const GRADING_FILTERS = {
  ALL: "all",
  WAITING: "waiting",
  GRADED: "graded",
  DELEGATED: "delegated",
} as const;
export const GRADING_ERRORS = {
  SCORES: "gradingScores",
  REASON: "gradingReason",
  CONFIRM: "gradingConfirm",
  GRAPH: "gradingGraph",
} as const;
export const GRADING_DELEGATION_STATES = { ACTIVE: "active", REVOKED: "revoked" } as const;
export const GRADING_MIN_SCORE = 0;
export const GRADING_ASSIGNMENT_ID = "course-assignment-research";
export const GRADING_MANUAL_ASSESSMENT_ID = "chinese-manual-writing";
export const GRADING_RESEARCH_ASSESSMENT_ID = "research-manual-writing";
export const GRADING_RESEARCH_QUESTION_ID = "q-meeting-summary";
export const GRADING_RESEARCH_REVISION_ID = "meeting-summary:r1";
export const GRADING_AUTHOR = "Noor Ali";
