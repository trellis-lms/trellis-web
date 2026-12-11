export const PRIVACY_KINDS = { EXPORT: "export", DELETE: "delete" } as const;
export const PRIVACY_SCOPES = ["practice", "tutor", "voice", "all"] as const;
// Shared vocabulary with Admin P2; identity and policy prerequisites remain explicit in self-service.
export const LEARNER_PRIVACY_STATES = {
  REQUESTED: "requested",
  VERIFICATION: "verificationNeeded",
  PROCESSING: "processing",
  REVIEW: "inReview",
  FAILED: "failed",
  HOLD: "retentionHold",
  COMPLETED: "completed",
  REJECTED: "rejected",
  POLICY: "policyUnavailable",
} as const;
export const PRIVACY_ACTIONS = { REQUEST: "privacyRequest" } as const;
export const PRIVACY_NOTE_LIMIT = 1000;
export const LEARNER_CHOICE_POLICY = "preview-choices-v1";
