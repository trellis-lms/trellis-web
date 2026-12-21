"use client";

import { useTranslations } from "next-intl";
import type { ReviewDeck } from "@/entities/learning/review/review.types";

/** The name of a deck as the learner reads it: a lesson's or a video's title, else their own words. */
export function useDeckLabel() {
  const t = useTranslations("learnerReview.decks");
  return (deck: Pick<ReviewDeck, "title">) => deck.title ?? t("own");
}
