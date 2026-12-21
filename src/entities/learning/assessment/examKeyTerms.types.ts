import type { PartOfSpeech } from "@/entities/learning/review/review.constants";
import type { KEY_TERM_ACTIONS, KEY_TERM_ERRORS } from "./examKeyTerms.constants";

/** A word the paper is about. It belongs to the exam, not to one revision of it or one round. */
export type ExamKeyTerm = {
  id: string;
  word: string;
  meaning: string;
  partOfSpeech: PartOfSpeech | null;
  example: string | null;
  createdAt: string;
  updatedAt: string;
  /** Raised by every edit, so a teacher on a stale screen is told instead of overwriting. */
  revision: number;
};

export type KeyTermDraft = {
  word: string;
  meaning: string;
  partOfSpeech: PartOfSpeech | null;
  example: string;
};

export type KeyTermCommand =
  | { kind: typeof KEY_TERM_ACTIONS.ADD; assessmentId: string; term: KeyTermDraft }
  | {
      kind: typeof KEY_TERM_ACTIONS.EDIT;
      assessmentId: string;
      termId: string;
      expectedRevision: number;
      term: KeyTermDraft;
    }
  | {
      kind: typeof KEY_TERM_ACTIONS.REMOVE;
      assessmentId: string;
      termId: string;
      expectedRevision: number;
    };

export type KeyTermError = (typeof KEY_TERM_ERRORS)[keyof typeof KEY_TERM_ERRORS];
