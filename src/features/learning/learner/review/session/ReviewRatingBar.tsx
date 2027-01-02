"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { REVIEW_RATINGS } from "@/entities/learning/review/review.constants";
import { intervalLabel } from "@/entities/learning/review/review.selectors";
import type { CardSchedule, ReviewRating } from "@/entities/learning/review/review.types";
import { cn } from "@/ui/lib/cn";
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
  isRevealing: boolean;
  onReveal: () => void;
  onRate: (rating: ReviewRating) => void;
};

const RATING_CLASS =
  "flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-control border px-2 py-2 outline-none transition-colors duration-fast hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring";
/** Red to forget, green to know. */
const RATING_TONES: Record<ReviewRating, string> = {
  [REVIEW_RATINGS.AGAIN]: "border-danger bg-danger-subtle",
  [REVIEW_RATINGS.HARD]: "border-warning bg-warning-subtle",
  [REVIEW_RATINGS.GOOD]: "border-success bg-success-subtle",
  [REVIEW_RATINGS.EASY]: "border-info bg-info-subtle",
};
const ALL_RATINGS_GRID = "grid grid-cols-2 gap-2 md:grid-cols-4";
const RATING_GRIDS: Readonly<Record<number, string>> = { 1: "grid", 2: "grid grid-cols-2 gap-2" };

/** "Show answer" first, then four ratings each with the time the card comes back. */
export function ReviewRatingBar({
  revealed,
  previews,
  now,
  ratings,
  isRevealSecondary,
  isRevealing,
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
        isLoading={isRevealing}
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
        const key = RATING_ORDER.indexOf(rating) + 1;
        return (
          <button
            key={rating}
            type="button"
            title={t("ratingKey", { key })}
            onClick={() => onRate(rating)}
            className={cn(RATING_CLASS, RATING_TONES[rating])}
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <span
                aria-hidden
                className="hidden size-5 items-center justify-center rounded-control bg-surface text-xs text-fg-muted md:flex"
              >
                {key}
              </span>
              {t(`ratings.${rating}`)}
            </span>
            <span className="text-xs text-fg-muted">
              {t("comesBack", { interval: t(`intervals.${interval.unit}`, { count: interval.value }) })}
            </span>
          </button>
        );
      })}
    </div>
  );
}
