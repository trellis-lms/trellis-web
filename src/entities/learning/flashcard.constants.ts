export const RECALL_RATINGS = { AGAIN: "again", HARD: "hard", GOOD: "good", EASY: "easy" } as const;
export const RECALL_ALGORITHM_VERSION = "fixed-interval-preview-v1";
export const RECALL_INTERVAL_MINUTES = { again: 10, hard: 1440, good: 4320, easy: 10080 } as const;
export const RECALL_MS_PER_MINUTE = 60000;
