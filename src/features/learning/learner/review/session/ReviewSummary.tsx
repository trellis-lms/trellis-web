"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { BatchSummary } from "@/entities/learning/review/review.types";
import type { Locale } from "@/i18n/routing";
import { formatClock, formatDateTime, formatNumber } from "@/shared/lib/format";
import { Flame, Trophy } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const MS_PER_SECOND = 1000;
const NO_VALUE = "–";
const TONES = {
  PLAIN: "bg-surface",
  SUCCESS: "bg-surface text-success",
  WARNING: "bg-surface text-warning",
} as const;

type Props = {
  summary: BatchSummary;
  /** Cards still waiting today; the next batch is offered only when there are some. */
  moreToday: number;
  /** Cards due today outside this deck or topic, offered once this one has nothing left. */
  moreElsewhere: number;
  wholeDayHref: string;
  canUndo: boolean;
  onContinue: () => void;
  onUndo: () => void;
  homeHref: string;
  homeLabel: string;
};

/** What one batch came to, and the two ways on. */
export function ReviewSummary({
  summary,
  moreToday,
  moreElsewhere,
  wholeDayHref,
  canUndo,
  onContinue,
  onUndo,
  homeHref,
  homeLabel,
}: Props) {
  const t = useTranslations("learnerReview.session.summary");
  const locale = useLocale() as Locale;
  const rows = [
    { key: "done", tone: TONES.PLAIN, value: formatNumber(summary.done, locale) },
    {
      key: "again",
      tone: summary.again ? TONES.WARNING : TONES.PLAIN,
      value: formatNumber(summary.again, locale),
    },
    { key: "time", tone: TONES.PLAIN, value: formatClock(summary.durationMs / MS_PER_SECOND) },
    {
      key: "retention",
      tone: TONES.SUCCESS,
      value:
        summary.retention === null
          ? NO_VALUE
          : formatNumber(summary.retention, locale, { style: "percent", maximumFractionDigits: 0 }),
    },
  ] as const;
  const leadsOn = moreToday > 0 || moreElsewhere > 0;
  return (
    <section className="flex min-w-0 flex-col items-center gap-6 rounded-card bg-tint-mint px-5 py-10 text-center motion-safe:animate-slide-in md:px-8">
      <span className="flex size-16 items-center justify-center rounded-card bg-success text-on-brand">
        <Icon icon={Trophy} size="lg" />
      </span>
      <div>
        <h2 className="text-xl font-semibold">{t("title")}</h2>
        {summary.streak > 0 ? (
          <p className="mt-2 flex items-center justify-center gap-1.5 text-sm text-fg-muted">
            <Icon icon={Flame} size="sm" className="text-warning" />
            {t("streak", { count: summary.streak })}
          </p>
        ) : null}
      </div>
      <dl className="grid w-full max-w-2xl grid-cols-2 gap-3 md:grid-cols-4">
        {rows.map(({ key, value, tone }) => (
          <div
            key={key}
            className={cn("flex min-w-0 flex-col-reverse justify-end rounded-control p-3", tone)}
          >
            <dt className="mt-1 text-xs text-fg-muted">{t(key)}</dt>
            <dd className="text-2xl font-semibold break-words tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-fg-muted">
        {summary.nextDue ? t("nextDue", { at: formatDateTime(summary.nextDue, locale) }) : t("nextNone")}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {moreToday > 0 ? (
          <Button variant="primary" label={t("continue", { count: moreToday })} onClick={onContinue} />
        ) : null}
        {moreElsewhere > 0 ? (
          <Button
            variant={moreToday > 0 ? "secondary" : "primary"}
            label={t("continueDay", { count: moreElsewhere })}
            href={wholeDayHref}
          />
        ) : null}
        <Button variant={leadsOn ? "secondary" : "primary"} label={homeLabel} href={homeHref} />
        {canUndo ? <Button variant="ghost" label={t("undoLast")} onClick={onUndo} /> : null}
      </div>
    </section>
  );
}
