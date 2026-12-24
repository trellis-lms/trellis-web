"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { MS_PER_DAY, REVIEW_RATINGS, REVIEW_STATES } from "@/entities/learning/review/review.constants";
import type { ReviewCard, ReviewLog } from "@/entities/learning/review/review.types";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import type { Locale } from "@/i18n/routing";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { BAR_MAX_SHARE, PERCENT, RATING_BADGES } from "../home/reviewHome.constants";
import { useIntervalText } from "../shared/useIntervalText";

const PAGE_SIZE = 6;
/** As many bars as fit at phone width with a value and a date on each. */
const CHART_ANSWERS = 6;
/** Fewer answers than this show no trend; the list already says it all. */
const CHART_MIN_ANSWERS = 3;
const MIN_BAR_PERCENT = 3;
const DAY_AND_MONTH: Intl.DateTimeFormatOptions = { day: "numeric", month: "numeric" };
const NEXT_DATE: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" };

const intervalOf = (log: ReviewLog) => Math.max(0, Date.parse(log.dueAfter) - Date.parse(log.reviewedAt));

type Props = {
  card: Pick<ReviewCard, "state" | "due" | "buriedUntil">;
  /** Oldest first. */
  logs: readonly ReviewLog[];
  now: string;
};

/** How one card has gone: the figures, how the gap between reviews grew, and every answer, newest first. */
export function CardHistory({ card, logs, now }: Props) {
  const t = useTranslations("learnerReview.card.history"),
    tRatings = useTranslations("learnerReview.session.ratings"),
    locale = useLocale() as Locale,
    intervalText = useIntervalText();

  function nextReview(): string {
    if (card.state === REVIEW_STATES.SUSPENDED) return t("paused");
    if (card.state === REVIEW_STATES.NEW) return t("notStarted");
    const due = Math.max(Date.parse(card.due), card.buriedUntil ? Date.parse(card.buriedUntil) : 0);
    return due <= Date.parse(now) ? t("dueNow") : formatDate(new Date(due).toISOString(), locale, NEXT_DATE);
  }

  const recent = logs.slice(-CHART_ANSWERS);
  // Equal gaps would draw a wall of equal bars.
  const hasTrend =
    recent.length >= CHART_MIN_ANSWERS &&
    new Set(recent.map((log) => intervalText(intervalOf(log)))).size > 1;

  return (
    <section
      aria-label={t("title")}
      className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5"
    >
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      <dl className="grid grid-cols-3 gap-4">
        <Fact label={t("answers")}>{t("times", { count: logs.length })}</Fact>
        <Fact label={t("chosen", { rating: tRatings(REVIEW_RATINGS.AGAIN) })}>
          {t("times", { count: logs.filter((log) => log.rating === REVIEW_RATINGS.AGAIN).length })}
        </Fact>
        <Fact label={t("next")}>{nextReview()}</Fact>
      </dl>
      {hasTrend ? <IntervalTrend logs={recent} /> : null}
      {logs.length ? (
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-sm font-semibold">{t("listTitle")}</h3>
          <PagedList items={logs.toReversed()} pageSize={PAGE_SIZE}>
            {(page) => (
              <ul className="divide-y divide-border">
                {page.map((log) => (
                  <li
                    key={log.clientReviewId}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="w-14 shrink-0">
                        <Badge variant={RATING_BADGES[log.rating]} label={tRatings(log.rating)} />
                      </span>
                      <span className="text-fg">
                        {t("intervalAfter", { interval: intervalText(intervalOf(log)) })}
                      </span>
                    </span>
                    <time dateTime={log.reviewedAt} className="text-xs text-fg-muted">
                      {formatDateTime(log.reviewedAt, locale)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </PagedList>
        </div>
      ) : (
        <p className="text-sm text-fg-muted">{t("empty")}</p>
      )}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="font-semibold break-words">{children}</dd>
    </div>
  );
}

/** The gap set after each of the last answers. Every bar prints its value and day, so height is never the only cue. */
function IntervalTrend({ logs }: { logs: readonly ReviewLog[] }) {
  const t = useTranslations("learnerReview.card.history"),
    locale = useLocale() as Locale,
    intervalText = useIntervalText();
  const bars = logs.map((log) => ({
    id: log.clientReviewId,
    span: intervalOf(log),
    day: formatDate(log.reviewedAt, locale, DAY_AND_MONTH),
  }));
  const longest = Math.max(MS_PER_DAY, ...bars.map((bar) => bar.span));
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h3 className="text-sm font-semibold">{t("trendTitle", { count: bars.length })}</h3>
      <ol
        role="img"
        aria-label={bars.map((bar) => `${bar.day}: ${intervalText(bar.span)}`).join("; ")}
        className="flex h-32 items-end gap-2"
      >
        {bars.map((bar) => (
          <li
            key={bar.id}
            aria-hidden
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 text-center text-xs"
          >
            <span className="text-fg-muted">{intervalText(bar.span)}</span>
            <span
              className="w-full max-w-6 rounded-control bg-info"
              style={{
                height: `${Math.max(MIN_BAR_PERCENT, (bar.span / longest) * PERCENT * BAR_MAX_SHARE)}%`,
              }}
            />
            <span className="text-fg-subtle tabular-nums">{bar.day}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
