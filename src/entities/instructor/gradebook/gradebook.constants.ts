import { GRADEBOOK_CLASS_PARAM, GRADEBOOK_EXAM_PARAM } from "@/shared/constants/routes/studio.routes";

/** Everything a teacher can pick in the "status" filter; a row matches a hand-in or a marking state. */
export const GRADEBOOK_STATUS = {
  HANDED_IN: "handedIn",
  LATE: "late",
  NOT_HANDED_IN: "notHandedIn",
  TO_MARK: "toMark",
  READY: "ready",
  RELEASED: "released",
  /** Scored again after its release; the student still sees the earlier score. */
  CHANGED: "changed",
} as const;

/** The address keeps the filters, so a view can be reopened or sent to someone. */
export const GRADEBOOK_QUERY = {
  SEARCH: "q",
  CLASS: GRADEBOOK_CLASS_PARAM,
  EXAM: GRADEBOOK_EXAM_PARAM,
  STATUS: "status",
  MIN: "min",
  MAX: "max",
  FROM: "from",
  TO: "to",
} as const;

/** The people who came in through a round's link sit in no class. */
export const GRADEBOOK_LINK_CLASS = "link";

/** Scores of different exams are compared, filtered and exported on this scale. */
export const GRADEBOOK_SCALE = 10;
