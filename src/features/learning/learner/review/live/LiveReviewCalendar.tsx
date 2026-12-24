"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { InfiniteData, UseInfiniteQueryResult } from "@tanstack/react-query";
import { toCalendarDay, toDayAnswer, toReviewCard } from "@/entities/learning/review/review.mappers";
import {
  useReviewDayAnswers,
  useReviewDayDue,
  useReviewDays,
} from "@/entities/learning/review/review.queries";
import { monthOf } from "@/entities/learning/review/review.stats";
import type { CalendarDay } from "@/entities/learning/review/review.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { DayPanel, type DayList } from "../home/DayPanel";
import { ReviewCalendar } from "../home/ReviewCalendar";

type Props = { today: string; zone: string };

/** The review calendar on the backend: one month at a time, a day's lists when it is opened. */
export function LiveReviewCalendar({ today, zone }: Props) {
  const tRoot = useTranslations();
  const [month, setMonth] = useState(monthOf(today));
  const days = useReviewDays(month);
  return (
    <ReviewCalendar
      today={today}
      month={month}
      onMonthChange={setMonth}
      days={days.data?.map(toCalendarDay) ?? null}
      failure={
        days.isError && !days.data
          ? { description: getApiErrorMessage(days.error, tRoot), onRetry: () => void days.refetch() }
          : undefined
      }
      renderDay={(day, onClose) => <LiveDayPanel day={day} today={today} zone={zone} onClose={onClose} />}
    />
  );
}

function LiveDayPanel({ day, today, zone, onClose }: Props & { day: CalendarDay; onClose: () => void }) {
  // The calendar already says when a list is empty, so an empty one is not asked for.
  const hasAnswers = day.total > 0;
  const hasDue = Boolean(day.due);
  const answers = useDayList(useReviewDayAnswers(day.day, hasAnswers), hasAnswers, toDayAnswer);
  const due = useDayList(useReviewDayDue(day.day, hasDue), hasDue, toReviewCard);
  return <DayPanel day={day} today={today} zone={zone} answers={answers} due={due} onClose={onClose} />;
}

function useDayList<Wire, T>(
  query: UseInfiniteQueryResult<InfiniteData<{ items: Wire[] }>>,
  isAsked: boolean,
  toItem: (item: Wire) => T,
): DayList<T> {
  const tRoot = useTranslations();
  const items = query.data?.pages.flatMap((page) => page.items.map(toItem)) ?? (isAsked ? null : []);
  return {
    items,
    error: query.isError && !items ? getApiErrorMessage(query.error, tRoot) : null,
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    moreFailed: query.isFetchNextPageError,
    onMore: () => void query.fetchNextPage(),
    onRetry: () => void query.refetch(),
  };
}
