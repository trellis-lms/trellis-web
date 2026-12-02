export const EVENT_STATES = {
  DELIVERED: "delivered",
  PENDING: "pending",
  DEAD: "dead",
  RECOVERING: "recovering",
} as const;

export const JOB_STATES = {
  QUEUED: "queued",
  RUNNING: "running",
  SUCCEEDED: "succeeded",
  FAILED: "failed",
} as const;

export const RECOVERY_KINDS = {
  REPLAY: "replay",
  REBUILD: "rebuild",
  REINDEX: "reindex",
} as const;

export const OPERATIONS_FEATURES = {
  SEARCH: "search",
  PROGRESS: "progress",
  LIBRARY: "library",
  ANNOUNCEMENTS: "announcements",
} as const;
export const SYNC_STATES = { SYNCED: "synced", OUTDATED: "outdated", PROCESSING: "processing" } as const;

export const JOB_STEPS = { START: "start", SUCCEED: "succeed", FAIL: "fail" } as const;
export const HEALTH_STATES = {
  HEALTHY: "healthy",
  DEGRADED: "degraded",
  UNAVAILABLE: "unavailable",
} as const;
export const OPERATIONS_ERRORS = {
  BUSY: "busy",
  DUPLICATE: "duplicate",
  STATE: "state",
  CONFIRM: "confirm",
} as const;
export const OPERATIONS_VIEWS = {
  EVENTS: "events",
  DLQ: "deadLetters",
  JOBS: "jobs",
  HEALTH: "health",
  PROJECTIONS: "projections",
} as const;
export const OPERATIONS_PROGRESS = { QUEUED: 0, RUNNING: 45, COMPLETE: 100 } as const;
export const RECOVERY_AUDIT_ACTIONS = {
  QUEUE: "queue",
  START: "start",
  SUCCEED: "succeed",
  FAIL: "fail",
} as const;
