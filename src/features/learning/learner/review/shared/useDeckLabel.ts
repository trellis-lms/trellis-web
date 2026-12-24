"use client";

import { useTranslations } from "next-intl";
import { DECK_KINDS } from "@/entities/learning/review/review.constants";
import type { ReviewDeck } from "@/entities/learning/review/review.types";

/** The name of a deck as the learner reads it: a lesson's or a video's title, or their own words. */
export function useDeckLabel() {
  const t = useTranslations("learnerReview.decks");
  return (deck: Pick<ReviewDeck, "title" | "kind">) =>
    deck.title ?? (deck.kind === DECK_KINDS.VIDEO ? t("untitledVideo") : t("own"));
}
