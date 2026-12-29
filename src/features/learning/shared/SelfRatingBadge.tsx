"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { SELF_RATINGS, type SelfRating } from "@/entities/learning/videoStudy/videoStudy.constants";

const SELF_RATING_BADGES = {
  [SELF_RATINGS.HARD]: "error",
  [SELF_RATINGS.OK]: "warning",
  [SELF_RATINGS.GOOD]: "success",
} as const satisfies Record<SelfRating, string>;

/** How the learner rated a sentence they said, in the words of the exercise itself. */
export function SelfRatingBadge({ rating }: { rating: SelfRating }) {
  const t = useTranslations("videoStudy.shadowing.ratings");
  return <Badge variant={SELF_RATING_BADGES[rating]} label={t(rating)} />;
}
