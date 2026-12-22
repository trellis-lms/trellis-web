import {
  QUIZ_STANDINGS,
  ROSTER_STATUSES,
  type QuizStanding,
  type RosterStatus,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import { SELF_RATINGS, type SelfRating } from "@/entities/learning/videoStudy/videoStudy.constants";

export const ROSTER_BADGES = {
  [ROSTER_STATUSES.OVERDUE]: "error",
  [ROSTER_STATUSES.NOT_STARTED]: "neutral",
  [ROSTER_STATUSES.STARTED]: "info",
  [ROSTER_STATUSES.QUIZ_MISSED]: "error",
  [ROSTER_STATUSES.COMPLETED_LATE]: "warning",
  [ROSTER_STATUSES.COMPLETED]: "success",
} as const satisfies Record<RosterStatus, string>;

/** The words for where a student stands with the exam; without one there is nothing to say. */
export const QUIZ_LABELS = {
  [QUIZ_STANDINGS.NONE]: null,
  [QUIZ_STANDINGS.WAITING]: "quizPending",
  [QUIZ_STANDINGS.HANDED_IN]: "quizHandedIn",
  [QUIZ_STANDINGS.MISSED]: "quizMissed",
} as const satisfies Record<QuizStanding, string | null>;

export const SELF_RATING_BADGES = {
  [SELF_RATINGS.HARD]: "error",
  [SELF_RATINGS.OK]: "warning",
  [SELF_RATINGS.GOOD]: "success",
} as const satisfies Record<SelfRating, string>;

/** Who a reminder goes to: nothing done yet, or the due date has passed. */
export const REMINDED_STATUSES: ReadonlySet<RosterStatus> = new Set([
  ROSTER_STATUSES.OVERDUE,
  ROSTER_STATUSES.NOT_STARTED,
]);

export const ROSTER_PAGE_SIZE = 10;
/** More than this and the panel stops being a short list of what to teach again. */
export const WEAK_SENTENCES_SHOWN = 3;
export const RESULT_DRAWER_WIDTH = 460;
export const PANEL_CLASS = "min-w-0 rounded-card border border-border bg-surface";
