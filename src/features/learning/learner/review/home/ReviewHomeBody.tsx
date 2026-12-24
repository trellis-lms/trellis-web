"use client";

import { FORECAST_DAYS } from "@/entities/learning/review/review.constants";
import { addDays, dueByDay, studyDayOf } from "@/entities/learning/review/review.selectors";
import { reviewDecks, reviewOverview } from "@/entities/learning/review/review.stats";
import type { ReviewStore } from "@/entities/learning/review/review.types";
import { ReviewGuideEmpty } from "./ReviewGuideEmpty";
import { ReviewHomeLayout } from "./ReviewHomeLayout";
import { SampleReviewCalendar } from "./SampleReviewCalendar";

type Props = {
  store: ReviewStore & Parameters<typeof reviewDecks>[0];
  learnerId: string;
  now: string;
  zone: string;
};

/**
 * Everything on the review home under the header: Today, the progress and deck blocks,
 * the calendar and the forecast. It is one lazy chunk, so the route's first load carries only the header.
 */
export function ReviewHomeBody({ store, learnerId, now, zone }: Props) {
  const overview = reviewOverview(store, learnerId, now, zone);
  if (!overview.total) return <ReviewGuideEmpty />;
  const today = studyDayOf(now, zone);
  return (
    <ReviewHomeLayout
      overview={overview}
      decks={reviewDecks(store, learnerId, now, zone)}
      forecast={dueByDay(store, learnerId, today, addDays(today, FORECAST_DAYS - 1), now, zone)}
      today={today}
      calendar={<SampleReviewCalendar store={store} learnerId={learnerId} now={now} zone={zone} />}
    />
  );
}
