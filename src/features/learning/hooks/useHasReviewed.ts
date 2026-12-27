"use client";

import { useReviewTotals } from "@/entities/learning/review/review.queries";
import { useReviewLearner } from "../learner/review/shared/useReviewLearner";

/**
 * Whether the student has ever answered a card: the review guide no longer opens by itself then. A
 * hook for the review pages and for its settings row, so both follow one rule. Undefined until known.
 */
export function useHasReviewed(isAsked: boolean): boolean | undefined {
  const learner = useReviewLearner();
  const totals = useReviewTotals(!learner && isAsked);
  if (!isAsked) return undefined;
  if (learner) return learner.store.reviewLogs.some((log) => log.learnerId === learner.learnerId);
  // Totals that cannot be read show no guide either way, so the switch stays as stored.
  if (totals.isError && !totals.data) return false;
  // A card that has been answered is no longer new.
  return totals.data && totals.data.learning + totals.data.young + totals.data.mature > 0;
}
