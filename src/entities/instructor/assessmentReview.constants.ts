export const ASSESSMENT_REVIEW_ID = "mixed-skills-review";
export const ASSESSMENT_DURATION_MIN = 1;
export const ASSESSMENT_DURATION_MAX = 180;
export const ASSESSMENT_ATTEMPTS_MAX = 5;
export const ASSESSMENT_SETTINGS_DEFAULT = {
  durationMinutes: 30,
  maxAttempts: 1,
  feedback: "afterReview" as const,
};
export const ASSESSMENT_FEEDBACK = {
  AFTER_REVIEW: "afterReview",
  AFTER_CLOSE: "afterClose",
  HIDDEN: "hidden",
} as const;
