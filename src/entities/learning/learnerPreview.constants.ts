export const LEARNER_PERSONAS = { MAIN: "learner", OTHER: "otherLearner", NONE: "noAccess" } as const;
export const LEARNER_IDENTITIES = {
  learner: { id: "1002", name: "Minh Anh" },
  otherLearner: { id: "1007", name: "Taylor Reed" },
  noAccess: { id: "unassigned", name: "Unassigned learner" },
} as const;
export const LEARNER_ACCESS = { AVAILABLE: "available", EXPIRED: "expired", REVOKED: "revoked" } as const;
export const LEARNER_OUTCOMES = { SUCCESS: "success", FAILURE: "failure", CONFLICT: "conflict" } as const;
export const LEARNER_ERRORS = {
  NOT_FOUND: "notFound",
  REQUIRED: "required",
  CONFLICT: "conflict",
  FAILURE: "failure",
  DUPLICATE: "duplicate",
  CONSENT: "consent",
} as const;
export const LEARNER_NOW = "2026-12-04T02:00:00Z";
export const LEARNER_ACTION_DELAY = 350;
export const LEARNER_SOURCE_STATES = {
  AVAILABLE: "available",
  REVOKED: "revoked",
  UNAVAILABLE: "unavailable",
} as const;
export const LEARNER_COURSE_SLUGS = {
  CHINESE: "chinese-i-foundations",
  ENGLISH: "english-everyday-communication",
  RESEARCH: "business-chinese",
} as const;
