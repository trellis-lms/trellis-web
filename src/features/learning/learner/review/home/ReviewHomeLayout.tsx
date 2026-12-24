"use client";

import type { ReactNode } from "react";
import type { DayDue, ReviewDeck, ReviewOverview } from "@/entities/learning/review/review.types";
import { DeckList } from "./DeckList";
import { ForecastChart } from "./ForecastChart";
import { ProgressBlock } from "./ProgressBlock";
import { TodayCard } from "./TodayCard";

type Props = {
  overview: ReviewOverview;
  decks: ReviewDeck[];
  forecast: DayDue[];
  today: string;
  calendar: ReactNode;
  onRetryProgress?: (() => void) | undefined;
};

/** The review home of a learner with cards: Today first, then progress and decks beside the calendar and the coming days. */
export function ReviewHomeLayout({ overview, decks, forecast, today, calendar, onRetryProgress }: Props) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <TodayCard overview={overview} />
      <div className="grid min-w-0 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <ProgressBlock overview={overview} onRetry={onRetryProgress} />
          <DeckList decks={decks} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          {calendar}
          <ForecastChart days={forecast} today={today} />
        </div>
      </div>
    </div>
  );
}
