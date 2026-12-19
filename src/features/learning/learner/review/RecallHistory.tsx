"use client";
import { useLocale, useTranslations } from "next-intl";
import { RECALL_RATINGS } from "@/entities/learning/library/flashcard.constants";
import type { WordReviewLog } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { Locale } from "@/i18n/routing";
import { formatDateTime, formatRelativeTime } from "@/shared/lib/format";

const SHOWN = 8;
const RATING_TONES = {
  [RECALL_RATINGS.AGAIN]: "bg-danger",
  [RECALL_RATINGS.HARD]: "bg-warning",
  [RECALL_RATINGS.GOOD]: "bg-success",
  [RECALL_RATINGS.EASY]: "bg-info",
} as const;

/** The latest ratings, newest first, with when each word comes back. */
export function RecallHistory({ logs, now }: { logs: WordReviewLog[]; now: string }) {
  const t = useTranslations("learnerReview"),
    locale = useLocale() as Locale;
  const latest = logs.toSorted((a, b) => b.reviewedAt.localeCompare(a.reviewedAt)).slice(0, SHOWN);
  return (
    <section className="min-w-0 rounded-card border border-border bg-surface">
      <h2 className="border-b border-border px-4 py-3 font-semibold">{t("history")}</h2>
      {latest.length ? (
        <ol className="divide-y divide-border">
          {latest.map((item) => (
            <li key={item.id} className="flex min-w-0 items-start gap-3 px-4 py-3">
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${RATING_TONES[item.rating]}`} />
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block text-sm font-medium break-words">{item.word}</span>
                <span className="block text-xs text-fg-muted">
                  {t(`ratings.${item.rating}`)} · {formatRelativeTime(item.reviewedAt, locale, new Date(now))}
                </span>
                <span className="block text-xs text-fg-subtle">
                  {t("nextDue", { date: formatDateTime(item.dueAt, locale) })}
                </span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="px-4 py-4 text-sm text-fg-muted">{t("noHistory")}</p>
      )}
    </section>
  );
}
