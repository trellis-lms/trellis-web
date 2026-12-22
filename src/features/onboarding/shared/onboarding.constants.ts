export const TOUR_STEP_IDS = {
  CLASS: "class",
  INVITE: "invite",
  EXAM: "exam",
  ASSIGN: "assign",
  GRADE: "grade",
  JOIN: "join",
  TAKE: "take",
  RESULT: "result",
  WORDS: "words",
} as const;

/** Each role's chain in the order it happens; the welcome lists it and the tour walks it. */
export const TOUR_CHAINS = {
  teacher: [
    TOUR_STEP_IDS.CLASS,
    TOUR_STEP_IDS.INVITE,
    TOUR_STEP_IDS.EXAM,
    TOUR_STEP_IDS.ASSIGN,
    TOUR_STEP_IDS.GRADE,
  ],
  student: [TOUR_STEP_IDS.JOIN, TOUR_STEP_IDS.TAKE, TOUR_STEP_IDS.RESULT, TOUR_STEP_IDS.WORDS],
} as const;

export type TourStepId = (typeof TOUR_STEP_IDS)[keyof typeof TOUR_STEP_IDS];

/** Element ids the tour points at; the page that owns the control sets them. */
export const TOUR_TARGETS = {
  CLASS: "tour-class",
  INVITE: "tour-invite",
  EXAM: "tour-exam",
  ASSIGN: "tour-assign",
  GRADE: "tour-grade",
  JOIN: "tour-join",
  TAKE: "tour-take",
  RESULT: "tour-result",
  WORDS: "tour-words",
} as const;
