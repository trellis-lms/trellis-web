"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { ReviewOverview } from "@/entities/learning/review/review.types";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDateTime } from "@/shared/lib/format";
import { CircleCheck, Layers } from "@/ui/icons/lucide";
import { IconTile } from "@/ui/primitives/IconTile";
import { GUIDE_TARGETS } from "./reviewHome.constants";
import { useSessionLink } from "../shared/useSessionLink";

/**
 * What to do today in one card: how many cards and new words, about how long, and the start button.
 * With nothing due it says when the next card comes back and offers new words if any are left.
 */
export function TodayCard({ overview }: { overview: ReviewOverview }) {
  const sessionLink = useSessionLink();
  const t = useTranslations("learnerReview.today"),
    locale = useLocale() as Locale;
  const workToday = overview.due + overview.fresh;
  const hasNewLeft = overview.buckets.new > 0;
  return (
    <section
      id={GUIDE_TARGETS.TODAY}
      aria-label={t("label")}
      className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5"
    >
      <div className="flex min-w-0 items-start gap-3">
        {workToday ? (
          <IconTile icon={Layers} className="bg-info-subtle" />
        ) : (
          <IconTile icon={CircleCheck} className="bg-success-subtle" />
        )}
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">
            {workToday
              ? t("title", { due: overview.due, fresh: overview.fresh, minutes: overview.minutes })
              : t("doneTitle")}
          </h2>
          <p className="mt-1 text-sm text-fg-muted">
            {workToday
              ? t("note")
              : overview.nextDue
                ? t("nextAt", { date: formatDateTime(overview.nextDue, locale) })
                : t("nothingScheduled")}
          </p>
        </div>
      </div>
      <span id={GUIDE_TARGETS.START} className="flex flex-wrap gap-2 self-start">
        {workToday ? (
          <Button
            variant="primary"
            label={t("start")}
            icon={<Icon icon={Layers} size="sm" />}
            {...sessionLink(LEARNING_ROUTES.reviewSession())}
          />
        ) : hasNewLeft ? (
          <Button
            variant="primary"
            label={t("moreNew")}
            {...sessionLink(LEARNING_ROUTES.reviewSession(undefined, { moreNew: true }))}
          />
        ) : null}
      </span>
    </section>
  );
}
