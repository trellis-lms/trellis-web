export const CONTENT_ACTIONS = {
  APPROVE: "approveQuestions",
  REJECT: "rejectQuestions",
  RIGHTS: "approveRights",
  REVOKE: "revokeRights",
} as const;
export const QUESTION_STATES = { DRAFT: "draft", APPROVED: "approved", REJECTED: "rejected" } as const;
export const RIGHTS_STATES = { PENDING: "pending", APPROVED: "approved", REVOKED: "revoked" } as const;
export const DATASET_LICENSES = {
  UNKNOWN: "unknown",
  AUTHORED: "authored",
  EDUCATIONAL: "educational",
} as const;
export const QUESTION_FLAGS = {
  ANSWER: "answer",
  DUPLICATE: "duplicate",
  AMBIGUOUS: "ambiguous",
  DISTRACTOR: "distractor",
} as const;
export const CONTENT_ERRORS = {
  REQUIRED: "required",
  FORBIDDEN: "forbidden",
  NOT_FOUND: "notFound",
  CONFLICT: "conflict",
  PINNED: "pinned",
  STATE: "state",
  QUALITY: "quality",
  ANSWER: "answer",
  RIGHTS: "rights",
  LICENSE: "license",
  FAILURE: "failure",
} as const;
export const CONTENT_VIEWS = { QUESTIONS: "questions", DATASETS: "datasets" } as const;
export const DATASET_VISIBILITY = "organization";
export const CONTENT_COMPARE_LIMIT = 3;
export const CONTENT_SCORE_MAX = 100;

export const CONTENT_COMPARE_MIN = 2;
export const QUESTION_MIN_OPTIONS = 2;
