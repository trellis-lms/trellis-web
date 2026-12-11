export const COURSE_VERSION_STATES = {
  DRAFT: "draft",
  PUBLISHED: "published",
  UNPUBLISHED: "unpublished",
} as const;
export const PREREQUISITE_KINDS = { COMPLETED: "completed", SCORE: "score" } as const;
export const VERSION_ACTIONS = { RULES: "rules", CREATE: "create", PUBLISH: "publish" } as const;
export const OUTCOME_FRAMEWORKS = { CEFR: "cefr", CHINESE: "chineseSample" } as const;
export const PREREQUISITE_SCORE_MIN = 0;
export const PREREQUISITE_SCORE_MAX = 100;
export const VERSION_ERRORS = {
  LOCKED: "locked",
  EXISTS: "exists",
  SUMMARY: "summary",
  SELF: "self",
  CYCLE: "cycle",
  TARGET: "target",
  SCORE: "score",
  TAXONOMY: "taxonomy",
  LANGUAGE: "language",
  PREFLIGHT: "preflight",
  UNSAVED: "unsaved",
} as const;
export const PREFLIGHT_CHECKS = {
  CONTENT: "content",
  RULES: "rules",
  SOURCE: "source",
  ASSESSMENTS: "assessments",
  SAVED: "saved",
} as const;
export const FIRST_VERSION_NUMBER = 1;
export const VERSION_AUTHOR = "Lan Chi";
export const VERSION_REFERENCE_KINDS = { ENROLLMENT: "enrollment", ATTEMPT: "attempt" } as const;
