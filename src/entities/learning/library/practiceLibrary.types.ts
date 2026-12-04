import type { SavedItem } from "./library.types";
import type { LearnerError } from "../preview/learnerPreview.types";
import type { LIBRARY_ACTIONS } from "./practiceLibrary.constants";
export type PracticeCandidate = Omit<SavedItem, "id" | "savedAt" | "isSourceAvailable"> & {
  identity: string;
  sourceId: string;
  example: string;
};
export type PracticeEntry = PracticeCandidate & {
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
