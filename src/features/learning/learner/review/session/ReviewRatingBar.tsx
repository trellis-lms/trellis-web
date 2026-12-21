"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { REVIEW_RATINGS } from "@/entities/learning/review/review.constants";
import { intervalLabel } from "@/entities/learning/review/review.selectors";
import type { CardSchedule, ReviewRating } from "@/entities/learning/review/review.types";
import { RATING_ORDER } from "./reviewSession.constants";

type Props = {
  revealed: boolean;
  /** What each button would schedule, from the scheduler. */
  previews: Record<ReviewRating, CardSchedule>;
  now: string;
  /** The ratings on offer: all four for a word, those its check allows for a sentence. */
  ratings: readonly ReviewRating[];
  /** The card has its own way to answer, so showing the answer is the way out, not the way on. */
  isRevealSecondary: boolean;
  onReveal: () => void;
  onRate: (rating: ReviewRating) => void;
};

const PRIMARY_RATING: ReviewRating = REVIEW_RATINGS.GOOD;
const ALL_RATINGS_GRID = "grid grid-cols-2 gap-2 md:grid-cols-4";
const RATING_GRIDS: Readonly<Record<number, string>> = { 1: "grid", 2: "grid grid-cols-2 gap-2" };

/** "Show answer" first, then four ratings each with the time the card comes back. */
export function ReviewRatingBar({
  revealed,
  previews,
  now,
  ratings,
  isRevealSecondary,
  onReveal,
  onRate,
}: Props) {
  const t = useTranslations("learnerReview.session");
  if (!revealed)
    return (
      <Button
        variant={isRevealSecondary ? "ghost" : "primary"}
        size="lg"
        width="100%"
        label={t("reveal")}
        tooltip={t("revealHint")}
        onClick={onReveal}
      />
    );
  return (
    <div
      role="group"
      aria-label={t("ratingGroup")}
      className={RATING_GRIDS[ratings.length] ?? ALL_RATINGS_GRID}
    >
      {ratings.map((rating) => {
        const interval = intervalLabel(Date.parse(previews[rating].due) - Date.parse(now));
        return (
          <Button
            key={rating}
            size="lg"
            width="100%"
            variant={rating === PRIMARY_RATING || ratings.length === 1 ? "primary" : "secondary"}
            label={t("rating", {
              name: t(`ratings.${rating}`),
              interval: t(`intervals.${interval.unit}`, { count: interval.value }),
            })}
            tooltip={t("ratingKey", { key: RATING_ORDER.indexOf(rating) + 1 })}
            onClick={() => onRate(rating)}
          />
        );
      })}
    </div>
  );
}
