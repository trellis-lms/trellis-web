export const SCORE_SCALE = 100;
export const SCORE_UNIT_TOLERANCE = 0.0000001;
export const SCORING_POLICIES = { HUNDREDTHS: "hundredthsV1" } as const;
/** Scores are compared across papers of different totals, so they are shown on the 10-point scale teachers use. */
export const GRADE_SCALE = 10;
/** How a true/false statement set earns its points; the teacher picks it per round. */
export const STATEMENT_SCORING = { ALL_OR_NOTHING: "ALL_OR_NOTHING", PARTIAL: "PARTIAL" } as const;
export type StatementScoring = (typeof STATEMENT_SCORING)[keyof typeof STATEMENT_SCORING];
/** The share earned by the number of right statements when there are four of them (index = right ones). */
export const FOUR_STATEMENT_SHARES = [0, 0.1, 0.25, 0.5, 1] as const;
