export const PRACTICE_MODES = { MASTERY: "mastery", RECOVERY: "recovery", TIMED: "timed" } as const;
export const PRACTICE_MODE_ACTIONS = {
  START: "startPracticeMode",
  PREFERENCES: "practiceGamePreferences",
  AWARD: "claimPracticeMilestone",
} as const;
export const PRACTICE_MILESTONES = {
  INDEPENDENT: "independentCompletion",
  DELAYED: "delayedRecovery",
} as const;
export const PRACTICE_MODE_ERRORS = {
  ACCESS: "modeAccess",
  STALE: "modeStale",
  SOURCE: "modeSource",
  COUNT: "modeCount",
  LIMIT: "modeLimit",
  REQUIRED: "modeRequired",
  EVIDENCE: "modeEvidence",
  PREFERENCES: "modePreferences",
} as const;
export const PRACTICE_MODE_LIMITS = {
  REQUEST_ID: 160,
  ITEMS: 20,
  RUNS: 30,
  MINUTES: 60,
  DEFAULT_ITEMS: 5,
  DEFAULT_MINUTES: 5,
  XP_INDEPENDENT: 10,
  XP_DELAYED: 20,
} as const;
export const PRACTICE_MODE_IDS = {
  SESSION: "practice-mode-",
  REQUEST: "practice-mode-request-",
  AWARD: "practice-milestone-",
} as const;
