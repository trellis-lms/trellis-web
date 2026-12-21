"use client";

import { useLocale, useTranslations } from "next-intl";
import type { DayDue } from "@/entities/learning/review/review.types";
import type { Locale } from "@/i18n/routing";
import { formatDayKey, formatDayOfMonth } from "../shared/formatDayKey";
import { BAR_MAX_SHARE, PERCENT } from "./reviewHome.constants";

const DAY_NAME: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "long" };

/**
 * Cards due over the next days as bars; the first bar is today and also holds what is overdue. Every
 * bar prints its count, so the height is never the only cue, and the whole chart has a text summary.
 */
export function ForecastChart({ days, today }: { days: readonly DayDue[]; today: string }) {
  const t = useTranslations("learnerReview.forecast"),
    locale = useLocale() as Locale;
  const peak = Math.max(1, ...days.map((entry) => entry.count));
  const total = days.reduce((sum, entry) => sum + entry.count, 0);
  return (
    <section
      aria-label={t("label")}
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
    >
      <div>
        <h2 className="text-lg font-semibold">{t("title", { count: days.length })}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
      </div>
      {total ? (
        <ol
          role="img"
          aria-label={t("summary", {
            total,
            list: days
              .map((entry) => `${formatDayKey(entry.day, locale, DAY_NAME)}: ${entry.count}`)
              .join("; "),
          })}
          className="flex h-40 items-end gap-1"
        >
          {days.map((entry) => (
            <li key={entry.day} aria-hidden className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1">
              <span className="text-center text-xs text-fg-muted tabular-nums">{entry.count || ""}</span>
              <span
                className={
                  entry.day === today ? "w-full rounded-control bg-brand" : "w-full rounded-control bg-info"
                }
                style={{
                  height: `${Math.max(entry.count ? 4 : 0, (entry.count / peak) * PERCENT * BAR_MAX_SHARE)}%`,
                }}
              />
              <span
                className={
                  entry.day === today
                    ? "text-center text-xs font-semibold text-fg"
                    : "text-center text-xs text-fg-subtle"
                }
              >
                {formatDayOfMonth(entry.day, locale)}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-fg-muted">{t("empty")}</p>
      )}
      {total ? <p className="text-xs text-fg-muted">{t("todayNote")}</p> : null}
    </section>
  );
}
