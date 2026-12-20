"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import type { BatchSummary } from "@/entities/learning/review/review.types";
import type { Locale } from "@/i18n/routing";
import { formatClock, formatDateTime, formatNumber } from "@/shared/lib/format";

const MS_PER_SECOND = 1000;

type Props = {
  summary: BatchSummary;
  /** Cards still waiting today; the next batch is offered only when there are some. */
  moreToday: number;
  canUndo: boolean;
  onContinue: () => void;
  onUndo: () => void;
  homeHref: string;
};

/** What one batch came to, and the two ways on. */
export function ReviewSummary({ summary, moreToday, canUndo, onContinue, onUndo, homeHref }: Props) {
  const t = useTranslations("learnerReview.session.summary");
  const locale = useLocale() as Locale;
  const rows = [
    { key: "done", value: formatNumber(summary.done, locale) },
    { key: "again", value: formatNumber(summary.again, locale) },
    { key: "time", value: formatClock(summary.durationMs / MS_PER_SECOND) },
    {
      key: "retention",
      value:
        summary.retention === null
          ? t("retentionNone")
          : formatNumber(summary.retention, locale, { style: "percent", maximumFractionDigits: 0 }),
    },
    {
      key: "nextDue",
      value: summary.nextDue ? formatDateTime(summary.nextDue, locale) : t("nextNone"),
    },
  ] as const;
  return (
    <section className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 motion-safe:animate-slide-in md:p-8">
      <div>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        {summary.streak > 0 ? (
          <p className="mt-1 text-sm text-fg-muted">{t("streak", { count: summary.streak })}</p>
        ) : null}
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {rows.map(({ key, value }) => (
          <div key={key} className="min-w-0 rounded-control bg-canvas p-3">
            <dt className="text-xs text-fg-muted">{t(key)}</dt>
            <dd className="mt-1 text-lg font-semibold break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        {moreToday > 0 ? <Button variant="primary" label={t("continue")} onClick={onContinue} /> : null}
        <Button variant={moreToday > 0 ? "secondary" : "primary"} label={t("home")} href={homeHref} />
        {canUndo ? <Button variant="ghost" label={t("undoLast")} onClick={onUndo} /> : null}
      </div>
    </section>
  );
}
