import type { GRADEBOOK_STATUS } from "./gradebook.constants";

export type GradebookStatus = (typeof GRADEBOOK_STATUS)[keyof typeof GRADEBOOK_STATUS];

/** One student's place in one assigned exam. */
export type GradebookRow = {
  key: string;
  studentKey: string;
  name: string;
  email: string;
  classKey: string;
  className: string | null;
  roundId: string;
  exam: string;
  givenAt: string;
  dueAt: string;
  handIn:
    typeof GRADEBOOK_STATUS.HANDED_IN | typeof GRADEBOOK_STATUS.LATE | typeof GRADEBOOK_STATUS.NOT_HANDED_IN;
  handedInAt: string | null;
  marking:
    | typeof GRADEBOOK_STATUS.TO_MARK
    | typeof GRADEBOOK_STATUS.READY
    | typeof GRADEBOOK_STATUS.RELEASED
    | typeof GRADEBOOK_STATUS.CHANGED
    | null;
  /** Null until the paper is fully marked. */
  score: number | null;
  maximum: number;
  scoreOfTen: number | null;
  /** The paper the row opens; null when nothing was handed in. */
  paper: { attemptId: string; isStandalone: boolean } | null;
};

export type GradebookFilters = {
  q?: string;
  classKey?: string;
  roundId?: string;
  status?: GradebookStatus;
  min?: number;
  max?: number;
  from?: string;
  to?: string;
};

export type GradebookFigures = {
  rows: number;
  handedIn: number;
  toMark: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
};
