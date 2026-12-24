"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { addDays } from "@/entities/learning/review/review.selectors";
import { monthBounds, monthOf, monthWeeks, shiftMonth } from "@/entities/learning/review/review.stats";
import type { CalendarDay } from "@/entities/learning/review/review.types";
import type { Locale } from "@/i18n/routing";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ChevronLeft, ChevronRight } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { formatDayKey } from "../shared/formatDayKey";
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

type Props = {
  today: string;
  /** The month on screen, `YYYY-MM`. */
  month: string;
  onMonthChange: (month: string) => void;
  /** The days of that month, or null while they load. */
  days: readonly CalendarDay[] | null;
  /** Set when the month could not be read. */
  failure?: { description: string; onRetry: () => void } | undefined;
  renderDay: (day: CalendarDay, onClose: () => void) => ReactNode;
};

/**
 * The review calendar (Lịch ôn): past days shaded by how many cards were answered, today ringed, later
 * days showing how many fall due. A month still loading keeps its grid, so the arrow keys and the page
 * do not jump. Each day is a button (arrow keys move between them, one tab stop)
 * that opens the list of that day beside the page.
 */
export function ReviewCalendar({ today, month, onMonthChange, days, failure, renderDay }: Props) {
  const t = useTranslations("learnerReview.calendar"),
    tRatings = useTranslations("learnerReview.session.ratings"),
    locale = useLocale() as Locale;
  const [focusDay, setFocusDay] = useState(today);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const { first } = monthBounds(month);
  const byDay = new Map(days?.map((entry) => [entry.day, entry]));
  const opened = openDay ? byDay.get(openDay) : undefined;
  // Keyboard focus moves with the arrows even across a month change, so it is done after the grid renders.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focusDay}"]`)?.focus();
  }, [focusDay, month]);
  const tabDay = monthOf(focusDay) === month ? focusDay : first;

  function describe(day: string): string {
    const date = formatDayKey(day, locale, DAY_FULL);
    const entry = byDay.get(day);
    if (!entry) return t("dayLoading", { date });
    const waiting = entry.due ?? 0;
    if (day > today) return t("dayDue", { date, count: waiting });
    const answered = entry.total;
    const split = RATING_ORDER_FOR_DISPLAY.map(
      (rating) => `${tRatings(rating)} ${entry.byRating[rating]}`,
    ).join(", ");
    const text = answered
      ? t("dayDone", { date, count: answered, split, minutes: Math.max(1, Math.round(entry.minutes)) })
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
    if (monthOf(next) !== month) onMonthChange(monthOf(next));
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
          onClick={() => onMonthChange(shiftMonth(month, -1))}
        />
        <p aria-live="polite" className="text-sm font-semibold capitalize">
          {formatDayKey(first, locale, MONTH_TITLE)}
        </p>
        <IconButton
          label={t("next")}
          icon={<Icon icon={ChevronRight} size="sm" />}
          onClick={() => onMonthChange(shiftMonth(month, 1))}
        />
      </div>
      {failure ? (
        <ErrorState
          title={t("loadFailed")}
          description={failure.description}
          retryLabel={t("retry")}
          onRetry={failure.onRetry}
        />
      ) : (
        <div
          ref={grid}
          role="group"
          aria-busy={!days}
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
                const entry = byDay.get(day);
                const isFuture = day > today;
                return (
                  <button
                    key={day}
                    type="button"
                    data-day={day}
                    tabIndex={day === tabDay ? 0 : -1}
                    aria-label={describe(day)}
                    aria-haspopup="dialog"
                    aria-disabled={!entry}
                    title={describe(day)}
                    onClick={() => {
                      setFocusDay(day);
                      if (entry) setOpenDay(day);
                    }}
                    onKeyDown={(event) => onKeyDown(event, day)}
                    className={cn(
                      "flex h-12 min-w-0 flex-col items-center justify-center rounded-control text-xs sm:h-14",
                      "outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring",
                      isFuture
                        ? "border border-dashed border-border bg-canvas text-fg"
                        : activityTone(entry?.total ?? 0),
                      day === today ? "border-2 border-brand" : null,
                    )}
                  >
                    <span>{formatDayKey(day, locale, DAY_NUMBER)}</span>
                    {entry ? (
                      <span className="font-semibold tabular-nums">
                        {(isFuture ? entry.due : entry.total) || ""}
                      </span>
                    ) : (
                      <Skeleton className="h-4 w-5 rounded-control" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
      <p className="text-xs text-fg-muted">{t("legend")}</p>
      {opened ? renderDay(opened, () => setOpenDay(null)) : null}
    </section>
  );
}
