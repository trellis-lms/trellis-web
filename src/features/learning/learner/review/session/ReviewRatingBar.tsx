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
  onReveal: () => void;
  onRate: (rating: ReviewRating) => void;
};

const PRIMARY_RATING: ReviewRating = REVIEW_RATINGS.GOOD;

/** "Show answer" first, then four ratings each with the time the card comes back. */
export function ReviewRatingBar({ revealed, previews, now, onReveal, onRate }: Props) {
  const t = useTranslations("learnerReview.session");
  if (!revealed)
    return (
      <Button
        variant="primary"
        size="lg"
        width="100%"
        label={t("reveal")}
        tooltip={t("revealHint")}
        onClick={onReveal}
      />
    );
  return (
    <div role="group" aria-label={t("ratingGroup")} className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {RATING_ORDER.map((rating, index) => {
        const interval = intervalLabel(Date.parse(previews[rating].due) - Date.parse(now));
        return (
          <Button
            key={rating}
            size="lg"
            width="100%"
            variant={rating === PRIMARY_RATING ? "primary" : "secondary"}
            label={t("rating", {
              name: t(`ratings.${rating}`),
              interval: t(`intervals.${interval.unit}`, { count: interval.value }),
            })}
            tooltip={t("ratingKey", { key: index + 1 })}
            onClick={() => onRate(rating)}
          />
        );
      })}
    </div>
  );
}
