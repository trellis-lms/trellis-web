import type { SavedItem } from "./library.types";
import type { LearnerError } from "../preview/learnerPreview.types";
import type { LIBRARY_ACTIONS } from "./practiceLibrary.constants";
type CourseCandidate = Omit<SavedItem, "id" | "savedAt" | "isSourceAvailable"> & {
  identity: string;
  sourceId: string;
  example: string;
};
type PersonalCandidate = {
  kind: "concept";
  identity: string;
  term: string;
  meaning: string;
  example: string;
  sourceId?: never;
  sourceCourse?: never;
  sourceLesson?: never;
  language?: never;
};
export type PracticeCandidate = CourseCandidate | PersonalCandidate;
import type { PersonalRecall } from "./recallAuthoring.types";
export type PracticeEntry = PracticeCandidate & {
  personal?: PersonalRecall;
  contentRevision?: number;
  id: string;
  ownerId: string;
  savedAt: string;
  personalNote: string;
  dueAt: string;
  revision: number;
};
export type LibraryCommand =
  | { kind: typeof LIBRARY_ACTIONS.SAVE; identity: string }
  | { kind: typeof LIBRARY_ACTIONS.NOTE; id: string; note: string; revision: number }
  | { kind: typeof LIBRARY_ACTIONS.REMOVE; id: string; revision: number };
export type LibraryResult =
  { ok: true; id: string; duplicate?: boolean } | { ok: false; error: LearnerError };
