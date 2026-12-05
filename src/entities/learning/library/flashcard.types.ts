import type { RECALL_RATINGS } from "./flashcard.constants";
import type { LearnerError } from "../preview/learnerPreview.types";
export type RecallRating = (typeof RECALL_RATINGS)[keyof typeof RECALL_RATINGS];
export type RecallCommand = {
  itemId: string;
  clientReviewId: string;
  rating: RecallRating;
  expectedRevision: number;
};
export type RecallLog = {
  contentRevision?: number;
  id: string;
  ownerId: string;
  itemId: string;
  term: string;
  rating: RecallRating;
  reviewedAt: string;
  dueAt: string;
  algorithmVersion: string;
  previousRevision: number;
};
export type RecallResult =
  { ok: true; dueAt: string; duplicate?: boolean } | { ok: false; error: LearnerError };
