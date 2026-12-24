"use client";

import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import type { ReviewOverview } from "@/entities/learning/review/review.types";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";
import { CalendarClock, Flame, Target } from "@/ui/icons/lucide";
import { BUCKET_TONES, PERCENT } from "./reviewHome.constants";

/**
 * Streak, 30-day retention, and every card by state as one stacked bar with its legend. Without
 * `showHistory` only the cards are shown: the server does not keep the streak and retention yet.
 */
export function ProgressBlock({
  overview,
  showHistory = true,
}: {
  overview: ReviewOverview;
  showHistory?: boolean;
}) {
  const t = useTranslations("learnerReview.progress"),
    locale = useLocale() as Locale;
  const stats = [
    { key: "streak", icon: Flame, value: t("days", { count: overview.streak }) },
    {
      key: "retention",
      icon: Target,
      value:
        overview.retention === null
          ? t("noRetention")
          : formatNumber(overview.retention, locale, { style: "percent", maximumFractionDigits: 0 }),
    },
    { key: "cards", icon: CalendarClock, value: formatNumber(overview.total, locale) },
  ] as const;
  const shown = showHistory ? stats : stats.filter(({ key }) => key === "cards");
  return (
    <section
      aria-label={t("label")}
      className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5"
    >
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      <dl className="grid grid-cols-3 gap-3">
        {shown.map(({ key, icon, value }) => (
          <div key={key} className="flex min-w-0 flex-col gap-1">
            <dt className="flex items-center gap-1.5 text-xs text-fg-muted">
              <Icon icon={icon} size="sm" color="secondary" />
              <span className="min-w-0 break-words">{t(`stats.${key}`)}</span>
            </dt>
            <dd className="text-xl leading-none font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {overview.total ? (
        <div className="flex min-w-0 flex-col gap-3">
          <div
            role="img"
            aria-label={t("barLabel", {
              parts: BUCKET_TONES.map(
                ({ bucket }) => `${t(`buckets.${bucket}`)} ${overview.buckets[bucket]}`,
              ).join(", "),
            })}
            className="flex h-3 w-full overflow-hidden rounded-control bg-surface-sunken"
          >
            {BUCKET_TONES.map(({ bucket, tone }) =>
              overview.buckets[bucket] ? (
                <span
                  key={bucket}
                  className={tone}
                  style={{ width: `${(overview.buckets[bucket] / overview.total) * PERCENT}%` }}
                />
              ) : null,
            )}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
            {BUCKET_TONES.map(({ bucket, tone }) => (
              <li key={bucket} className="flex items-center gap-1.5">
                <span aria-hidden className={`size-2.5 rounded-control ${tone}`} />
                {t(`buckets.${bucket}`)} · {overview.buckets[bucket]}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-fg-muted">{t("noCards")}</p>
      )}
    </section>
  );
}
