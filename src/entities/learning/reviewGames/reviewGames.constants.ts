import type { ErrorMessageMap } from "@/shared/api/errors";

/** How the student did on a question in the released paper; each value is also an i18n key segment. */
export const REVIEW_RESULTS = { RIGHT: "right", WRONG: "wrong" } as const;
export type ReviewResult = (typeof REVIEW_RESULTS)[keyof typeof REVIEW_RESULTS];

/** Which questions a review game plays; each value is also an i18n key segment. */
export const REVIEW_PICKS = { MISSED: "missed", ALL: "all", CUSTOM: "custom" } as const;
export type ReviewPick = (typeof REVIEW_PICKS)[keyof typeof REVIEW_PICKS];

/** The games a released paper can be replayed as; each value is also an i18n key segment. */
export const REVIEW_GAMES = { RACE: "race", CARDS: "cards" } as const;
export type ReviewGame = (typeof REVIEW_GAMES)[keyof typeof REVIEW_GAMES];

export const REVIEW_GAME_PAGE_SIZE = 10;

export const REVIEW_GAME_API = {
  LIST: "/api/me/review-games",
  DECK: "/api/me/review-games/:roundId",
  CHECK: "/api/me/review-games/:roundId/questions/:questionId/check",
  RUNS: "/api/me/review-games/:roundId/runs",
} as const;

/** The most answers one run may send. */
export const REVIEW_RUN_MAX_ANSWERS = 100;
export const REVIEW_RUN_ID_PREFIX = "run-";

export const REVIEW_GAME_ERRORS = {
  NOT_FOUND: "REVIEW_GAME_NOT_FOUND",
  QUESTION_NOT_FOUND: "REVIEW_GAME_QUESTION_NOT_FOUND",
} as const;

export const REVIEW_GAME_ERROR_MESSAGES: ErrorMessageMap = {
  [REVIEW_GAME_ERRORS.NOT_FOUND]: "learnerReview.games.errors.notFound",
  [REVIEW_GAME_ERRORS.QUESTION_NOT_FOUND]: "learnerReview.games.errors.notFound",
};
