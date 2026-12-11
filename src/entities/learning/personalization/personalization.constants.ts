export const PERSONALIZATION_MODES = {
  AVAILABLE: "available",
  UNAVAILABLE: "unavailable",
  INSUFFICIENT: "insufficient",
} as const;
export const LEARNING_GOALS = {
  BALANCED: "balanced",
  CONVERSATION: "conversation",
  READING: "reading",
} as const;
export const DAILY_MINUTES = [10, 15, 25, 45] as const;
export const STUDY_DAYS = ["today", "tomorrow", "weekend"] as const;
export const PLAN_ACTIONS = { PREFERENCES: "preferences", ADD: "planAdd", REMOVE: "planRemove" } as const;
export const EVIDENCE_STATES = {
  ESTIMATE: "estimate",
  STALE: "stale",
  INSUFFICIENT: "insufficient",
} as const;
export const RECOMMENDATION_REASONS = { RESUME: "resume", NEXT: "next", REVIEW: "review" } as const;
export const RECOMMENDATION_CONSENT_OFF = "consentOff";
export const RECOMMENDATION_VERSION = "preview-rules-v1";
