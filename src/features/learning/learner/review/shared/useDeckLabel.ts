"use client";

import { useTranslations } from "next-intl";
import { DECK_KINDS } from "@/entities/learning/review/review.constants";
import type { ReviewDeck } from "@/entities/learning/review/review.types";

/** The name of a deck as the learner reads it: a lesson's title, "Đề: {title}" for an exam, else their own words. */
export function useDeckLabel() {
  const t = useTranslations("learnerReview.decks");
  return (deck: Pick<ReviewDeck, "kind" | "title">) =>
    deck.kind === DECK_KINDS.EXAM ? t("exam", { title: deck.title ?? "" }) : (deck.title ?? t("own"));
}
