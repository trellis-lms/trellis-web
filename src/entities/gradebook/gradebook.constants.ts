import type { GradebookStatus } from "@/entities/instructor/gradebook/gradebook.types";
import { ROUND_ERROR_MESSAGES } from "@/entities/examRounds/examRounds.constants";
import type { GradebookQuery, GradebookRowDto } from "./gradebook.types";

export const GRADEBOOK_API = {
  ROWS: "/api/gradebook",
  FIGURES: "/api/gradebook/figures",
  EXPORTS: "/api/gradebook/exports",
} as const;

export const GRADEBOOK_PAGE_SIZE = 20;

/** The statuses of the filter and the badges, under the names the screen uses. */
export const STATUS_PARAMS = {
  handedIn: "HANDED_IN",
  late: "LATE",
  notHandedIn: "NOT_HANDED_IN",
  toMark: "TO_MARK",
  ready: "READY",
  released: "RELEASED",
  changed: "CHANGED",
} as const satisfies Record<GradebookStatus, NonNullable<GradebookQuery["status"]>>;

export const HAND_IN_LABELS = {
  HANDED_IN: "handedIn",
  LATE: "late",
  NOT_HANDED_IN: "notHandedIn",
} as const satisfies Record<GradebookRowDto["handInStatus"], GradebookStatus>;

export const MARKING_LABELS = {
  TO_MARK: "toMark",
  READY: "ready",
  RELEASED: "released",
  CHANGED: "changed",
} as const satisfies Record<NonNullable<GradebookRowDto["markingStatus"]>, GradebookStatus>;

export const GRADEBOOK_ERROR_MESSAGES = {
  ...ROUND_ERROR_MESSAGES,
  GRADEBOOK_EXPORT_TOO_LARGE: "gradebook.errors.tooLarge",
} as const;
