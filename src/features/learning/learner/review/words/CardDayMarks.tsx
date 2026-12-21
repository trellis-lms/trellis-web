"use client";

import { useLocale, useTranslations } from "next-intl";
import { addDays, daysBetween } from "@/entities/learning/review/review.selectors";
import type { DayReviews } from "@/entities/learning/review/review.types";
import type { Locale } from "@/i18n/routing";
import { cn } from "@/ui/lib/cn";
import { formatDayKey } from "../shared/formatDayKey";
import { activityTone, DAYS_PER_WEEK } from "../home/reviewHome.constants";

const WEEKS_SHOWN = 12;
const DAY_FULL: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" };

/**
 * The home calendar's per-day marks for one card: the last twelve weeks, a cell per day, shaded by how
 * many times the card was answered. The history list beside it holds the same facts as text.
 */
export function CardDayMarks({ marks, today }: { marks: readonly DayReviews[]; today: string }) {
  const t = useTranslations("learnerReview.card"),
    locale = useLocale() as Locale;
  const byDay = new Map(marks.map((entry) => [entry.day, entry]));
  const last = addDays(
    today,
    DAYS_PER_WEEK - 1 - ((new Date(`${today}T00:00:00Z`).getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK),
  );
  const days = daysBetween(addDays(last, -(WEEKS_SHOWN * DAYS_PER_WEEK) + 1), last);
  const answered = [...byDay.values()].reduce((sum, entry) => sum + entry.total, 0);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div
        role="img"
        aria-label={t("marksSummary", { count: answered, days: byDay.size, weeks: WEEKS_SHOWN })}
        className="grid auto-cols-fr grid-flow-col grid-rows-7 gap-1 overflow-hidden"
      >
        {days.map((day) => {
          const entry = byDay.get(day);
          return (
            <span
              key={day}
              aria-hidden
              title={`${formatDayKey(day, locale, DAY_FULL)}: ${entry?.total ?? 0}`}
              className={cn(
                "flex aspect-square min-w-0 items-center justify-center rounded-control text-xs",
                day > today ? "bg-canvas" : activityTone(entry?.total ?? 0),
                day === today ? "border-2 border-brand" : null,
              )}
            >
              {entry?.total ?? ""}
            </span>
          );
        })}
      </div>
      <p className="text-xs text-fg-muted">{t("marksNote")}</p>
    </div>
  );
}
