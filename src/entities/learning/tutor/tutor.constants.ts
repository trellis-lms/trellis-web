export const TUTOR_PROMPTS = {
  EXPLAIN: "explain",
  EXAMPLE: "example",
  CUSTOM: "custom",
  QUIZ: "quiz",
} as const;
export const TUTOR_MODES = {
  AVAILABLE: "available",
  QUOTA: "quota",
  NO_CORPUS: "noCorpus",
  UNAVAILABLE: "unavailable",
  INSUFFICIENT: "insufficient",
} as const;
export const TUTOR_STATES = {
  ANSWER: "answer",
  REFUSED: "refused",
  QUOTA: "quota",
  NO_CORPUS: "noCorpus",
  UNAVAILABLE: "unavailable",
  INSUFFICIENT: "insufficient",
} as const;
export const TUTOR_ACTIONS = {
  ASK: "tutorAsk",
  FEEDBACK: "tutorFeedback",
  REPORT: "tutorReport",
  CLEAR: "tutorClear",
} as const;
export const TUTOR_REPORT_REASONS = ["incorrect", "unsupported", "inappropriate", "other"] as const;
export const TUTOR_FEEDBACK = { HELPFUL: "helpful", UNHELPFUL: "unhelpful" } as const;
export const TUTOR_QUESTION_LIMIT = 600;
export const TUTOR_NOTE_LIMIT = 1000;
