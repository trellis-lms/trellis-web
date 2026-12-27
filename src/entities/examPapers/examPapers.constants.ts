export const PAPERS_API = {
  PAPER: "/api/exam-attempts/:attemptId",
  GRADES: "/api/exam-attempts/:attemptId/grades",
  DEVICE_RECOVERY: "/api/exam-attempts/:attemptId/device-recovery",
} as const;

/** How one answer stands, which colours its card and its square in the question strip. */
export const PAPER_MARKS = {
  RIGHT: "right",
  PARTLY: "partly",
  WRONG: "wrong",
  UNANSWERED: "unanswered",
  PENDING: "pending",
  GRADED: "graded",
} as const;
export type PaperMark = (typeof PAPER_MARKS)[keyof typeof PAPER_MARKS];

/** Why a typed score cannot be saved. */
export const POINTS_PROBLEMS = { EMPTY: "empty", FORMAT: "format", RANGE: "range" } as const;
export type PointsProblem = (typeof POINTS_PROBLEMS)[keyof typeof POINTS_PROBLEMS];
