"use client";

import { useState } from "react";
import { DAY_LIST_PAGE_SIZE } from "@/entities/learning/review/review.constants";
import { findReviewCard, studyDayOf } from "@/entities/learning/review/review.selectors";
import { answersOnDay, calendarMonth, cardsDueOnDay, monthOf } from "@/entities/learning/review/review.stats";
import type { CalendarDay, ReviewStore } from "@/entities/learning/review/review.types";
import { DayPanel, type DayList } from "./DayPanel";
import { ReviewCalendar } from "./ReviewCalendar";
import { FIRST_PAGE, FIRST_URL_PAGE } from "@/shared/constants/pagination";

type StoreProps = { store: ReviewStore; learnerId: string; now: string; zone: string };

/** The review calendar over the sample store. */
export function SampleReviewCalendar(props: StoreProps) {
  const { store, learnerId, now, zone } = props;
  const today = studyDayOf(now, zone);
  const [month, setMonth] = useState(monthOf(today));
  return (
    <ReviewCalendar
      today={today}
      month={month}
      onMonthChange={setMonth}
      days={calendarMonth(store, learnerId, month, now, zone)}
      renderDay={(day, onClose) => <SampleDayPanel {...props} day={day} today={today} onClose={onClose} />}
    />
  );
}

function SampleDayPanel({
  store,
  learnerId,
  now,
  zone,
  day,
  today,
  onClose,
}: StoreProps & { day: CalendarDay; today: string; onClose: () => void }) {
  const answers = answersOnDay(store, learnerId, day.day, zone).map((log) => ({
    id: log.clientReviewId,
    cardId: findReviewCard(store, learnerId, log.cardId) ? log.cardId : null,
    word: log.word,
    rating: log.rating,
    reviewedAt: log.reviewedAt,
  }));
  const answerList = useShownPart(answers);
  const dueList = useShownPart(cardsDueOnDay(store, learnerId, day.day, now, zone));
  return (
    <DayPanel day={day} today={today} zone={zone} answers={answerList} due={dueList} onClose={onClose} />
  );
}

/** The sample store holds the whole list, so paging only picks the part to show. */
function useShownPart<T>(items: readonly T[]): DayList<T> {
  const [page, setPage] = useState(FIRST_PAGE);
  const start = page * DAY_LIST_PAGE_SIZE;
  return {
    items: items.slice(start, start + DAY_LIST_PAGE_SIZE),
    error: null,
    pager: {
      page: page + FIRST_URL_PAGE,
      totalPages: Math.max(1, Math.ceil(items.length / DAY_LIST_PAGE_SIZE)),
      isLoading: false,
      goTo: async (next) => setPage(next - FIRST_URL_PAGE),
    },
    moreFailed: false,
    onRetry: () => undefined,
  };
}
