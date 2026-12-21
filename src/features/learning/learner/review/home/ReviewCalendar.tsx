"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { addDays, dueByDay, reviewsByDay, studyDayOf } from "@/entities/learning/review/review.selectors";
import { monthBounds, monthOf, monthWeeks, shiftMonth } from "@/entities/learning/review/review.stats";
import type { DayDue, DayReviews, ReviewStore } from "@/entities/learning/review/review.types";
import type { Locale } from "@/i18n/routing";
import { ChevronLeft, ChevronRight } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { formatDayKey } from "../shared/formatDayKey";
import { DayPanel } from "./DayPanel";
import {
  activityTone,
  CALENDAR_FIRST_MONDAY,
  CALENDAR_KEYS,
  DAYS_PER_WEEK,
  RATING_ORDER_FOR_DISPLAY,
} from "./reviewHome.constants";

const MONTH_TITLE: Intl.DateTimeFormatOptions = { month: "long", year: "numeric" };
const WEEKDAY: Intl.DateTimeFormatOptions = { weekday: "short" };
const DAY_NUMBER: Intl.DateTimeFormatOptions = { day: "numeric" };
const DAY_FULL: Intl.DateTimeFormatOptions = {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
};
const ARROW_STEP: Record<string, number> = {
  [CALENDAR_KEYS.LEFT]: -1,
  [CALENDAR_KEYS.RIGHT]: 1,
  [CALENDAR_KEYS.UP]: -DAYS_PER_WEEK,
  [CALENDAR_KEYS.DOWN]: DAYS_PER_WEEK,
};
const WEEKDAY_DAYS = Array.from({ length: DAYS_PER_WEEK }, (_, index) =>
  addDays(CALENDAR_FIRST_MONDAY, index),
);

type Props = { store: ReviewStore; learnerId: string; now: string; zone: string };

/**
 * The review calendar (Lịch ôn): past days shaded by how many cards were answered, today ringed, later
 * days showing how many fall due. Each day is a button (arrow keys move between them, one tab stop)
 * that opens the list of that day beside the page.
 */
export function ReviewCalendar({ store, learnerId, now, zone }: Props) {
  const t = useTranslations("learnerReview.calendar"),
    tRatings = useTranslations("learnerReview.session.ratings"),
    locale = useLocale() as Locale;
  const today = studyDayOf(now, zone);
  const [month, setMonth] = useState(monthOf(today));
  const [focusDay, setFocusDay] = useState(today);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const { first, last } = monthBounds(month);
  const reviews = new Map<string, DayReviews>(
    reviewsByDay(store, learnerId, first, last, zone).map((entry) => [entry.day, entry]),
  );
  const due = new Map<string, DayDue>(
    dueByDay(store, learnerId, first, last, now, zone).map((entry) => [entry.day, entry]),
  );
  // Keyboard focus moves with the arrows even across a month change, so it is done after the grid renders.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focusDay}"]`)?.focus();
  }, [focusDay, month]);
  const tabDay = monthOf(focusDay) === month ? focusDay : first;

  function describe(day: string): string {
    const date = formatDayKey(day, locale, DAY_FULL);
    const done = reviews.get(day);
    const waiting = due.get(day)?.count ?? 0;
    if (day > today) return t("dayDue", { date, count: waiting });
    const answered = done?.total ?? 0;
    const split = RATING_ORDER_FOR_DISPLAY.map(
      (rating) => `${tRatings(rating)} ${done?.byRating[rating] ?? 0}`,
    ).join(", ");
    const text = answered
      ? t("dayDone", { date, count: answered, split, minutes: Math.max(1, Math.round(done?.minutes ?? 0)) })
      : t("dayNone", { date });
    return day === today ? `${text} ${t("dayTodayDue", { count: waiting })}` : text;
  }

  function onKeyDown(event: KeyboardEvent, day: string) {
    const step = ARROW_STEP[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = addDays(day, step);
    moveFocus.current = true;
    setFocusDay(next);
    setMonth(monthOf(next));
  }

  return (
    <section
      aria-label={t("label")}
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{t("title")}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <IconButton
          label={t("previous")}
          icon={<Icon icon={ChevronLeft} size="sm" />}
          onClick={() => setMonth(shiftMonth(month, -1))}
        />
        <p aria-live="polite" className="text-sm font-semibold capitalize">
          {formatDayKey(first, locale, MONTH_TITLE)}
        </p>
        <IconButton
          label={t("next")}
          icon={<Icon icon={ChevronRight} size="sm" />}
          onClick={() => setMonth(shiftMonth(month, 1))}
        />
      </div>
      <div
        ref={grid}
        role="group"
        aria-label={formatDayKey(first, locale, MONTH_TITLE)}
        className="flex flex-col gap-1"
      >
        <div className="grid grid-cols-7 gap-1" aria-hidden>
          {WEEKDAY_DAYS.map((day) => (
            <span key={day} className="text-center text-xs text-fg-muted">
              {formatDayKey(day, locale, WEEKDAY)}
            </span>
          ))}
        </div>
        {monthWeeks(month).map((week) => (
          <div key={week.find(Boolean) ?? month} className="grid grid-cols-7 gap-1">
            {week.map((day, index) => {
              if (!day) return <span key={`blank-${index}`} aria-hidden />;
              const answered = reviews.get(day)?.total ?? 0;
              const waiting = due.get(day)?.count ?? 0;
              const isFuture = day > today;
              return (
                <button
                  key={day}
                  type="button"
                  data-day={day}
                  tabIndex={day === tabDay ? 0 : -1}
                  aria-label={describe(day)}
                  aria-haspopup="dialog"
                  title={describe(day)}
                  onClick={() => {
                    setFocusDay(day);
                    setOpenDay(day);
                  }}
                  onKeyDown={(event) => onKeyDown(event, day)}
                  className={cn(
                    "flex h-12 min-w-0 flex-col items-center justify-center rounded-control text-xs sm:h-14",
                    "outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring",
                    isFuture
                      ? "border border-dashed border-border bg-canvas text-fg"
                      : activityTone(answered),
                    day === today ? "border-2 border-brand" : null,
                  )}
                >
                  <span className="text-fg-muted">{formatDayKey(day, locale, DAY_NUMBER)}</span>
                  <span className="font-semibold tabular-nums">
                    {isFuture ? waiting || "" : answered || ""}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="text-xs text-fg-muted">{t("legend")}</p>
      {openDay ? (
        <DayPanel
          day={openDay}
          store={store}
          learnerId={learnerId}
          now={now}
          zone={zone}
          isOpen
          onClose={() => setOpenDay(null)}
        />
      ) : null}
    </section>
  );
}
