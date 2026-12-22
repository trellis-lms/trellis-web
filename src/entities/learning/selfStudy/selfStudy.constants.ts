/** Limits a student's own set must keep, as the backend will check them. */
export const SELF_STUDY_LIMITS = { TITLE: 120, SUBJECT: 60, TEXT: 50_000 } as const;
/** Prefix of a set id made in the browser before the backend assigns one. */
export const SELF_STUDY_ID_PREFIX = "self-study";
/** Where a question stands for its author: known on its latest turn, missed on it, or never turned. */
export const QUESTION_STATES = { KNOWN: "known", MISSED: "missed", NEW: "new" } as const;
