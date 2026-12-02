export const AI_PROVIDER_STATES = {
  READY: "ready",
  DEGRADED: "degraded",
  UNAVAILABLE: "unavailable",
} as const;
export const AI_RUN_STATES = {
  QUEUED: "queued",
  RUNNING: "running",
  COMPLETED: "completed",
  FAILED: "failed",
  CANCELLED: "cancelled",
} as const;
export const AI_WORKLOADS = { QUESTIONS: "questions", SUMMARY: "summary" } as const;
export const AI_MODEL_IDS = { BALANCED: "balanced", QUALITY: "quality", COMPACT: "compact" } as const;
export const AI_CREDENTIAL_REFS = { PRIMARY: "managed/primary", SECONDARY: "managed/secondary" } as const;
export const AI_ACTIONS = {
  POLICY: "savePolicy",
  BUDGET: "saveBudget",
  TEST: "testProvider",
  PAUSE: "pauseAi",
  RESUME: "resumeAi",
  RETRY: "retryRun",
  CANCEL: "cancelRun",
  START: "startRun",
  COMPLETE: "completeRun",
  FAIL: "failRun",
  RECONCILE: "reconcileUsage",
} as const;
export const AI_ERRORS = {
  REQUIRED: "required",
  FORBIDDEN: "forbidden",
  NOT_FOUND: "notFound",
  CONFLICT: "conflict",
  INVALID: "invalid",
  PAUSED: "paused",
  PROVIDER: "provider",
  LIMIT: "limit",
  QUOTA: "quota",
  RETRIES: "retries",
  DUPLICATE: "duplicate",
  STATE: "state",
  FAILURE: "failure",
  SOURCE: "source",
} as const;
export const AI_LEDGER_STATES = { PENDING: "pending", RECONCILED: "reconciled" } as const;
export const AI_TIMELINE_STEPS = {
  REQUESTED: "requested",
  STARTED: "started",
  FINISHED: "finished",
  CANCELLED: "cancelled",
} as const;
export const AI_TOOL_NAMES = { SOURCE: "sourceLookup", CHECK: "draftCheck" } as const;
export const AI_MAX_ATTEMPTS = 3;
export const AI_MAX_BUDGET_CENTS = 1_000_000;
export const AI_CURRENCY = "USD";
export const AI_CENTS_PER_UNIT = 100;
export const AI_SAMPLE_SETTLEMENT = {
  COMPLETE_CENTS: 35,
  COMPLETE_UNITS: 1000,
  FAILED_CENTS: 12,
  FAILED_UNITS: 350,
  CANCELLED_CENTS: 20,
  CANCELLED_UNITS: 500,
} as const;
export const AI_SAMPLE_RESERVATION = { CENTS: 60, UNITS: 1500 } as const;
export const AI_PERIOD = "2026-12";

export const AI_VIEWS = { PROVIDERS: "providers", BUDGETS: "budgets", USAGE: "usage", RUNS: "runs" } as const;
