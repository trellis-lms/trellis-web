"use client";

import { useTranslations } from "next-intl";
import { MS_PER_DAY } from "@/entities/learning/review/review.constants";
import type { ReviewLog } from "@/entities/learning/review/review.types";
import { useIntervalText } from "../shared/useIntervalText";
import { BAR_MAX_SHARE, PERCENT } from "../home/reviewHome.constants";

const SHOWN_ANSWERS = 24;

/**
 * How long the card was scheduled for after each answer, oldest left. A growing row of bars is a word
 * that is sticking; a drop is a lapse. The summary below is the same information in words.
 */
export function IntervalChart({ logs }: { logs: readonly ReviewLog[] }) {
  const t = useTranslations("learnerReview.card"),
    intervalText = useIntervalText();
  const shown = logs.slice(-SHOWN_ANSWERS);
  if (!shown.length) return <p className="text-sm text-fg-muted">{t("noHistory")}</p>;
  const spans = shown.map((log) => Math.max(0, Date.parse(log.dueAfter) - Date.parse(log.reviewedAt)));
  const longest = Math.max(MS_PER_DAY, ...spans);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <ol
        role="img"
        aria-label={t("chartSummary", {
          count: shown.length,
          first: intervalText(spans[0] ?? 0),
          last: intervalText(spans[spans.length - 1] ?? 0),
        })}
        className="flex h-28 items-end gap-1"
      >
        {spans.map((span, index) => (
          <li key={shown[index]?.clientReviewId} aria-hidden className="flex h-full min-w-0 flex-1 items-end">
            <span
              className="w-full rounded-control bg-info"
              style={{ height: `${Math.max(3, (span / longest) * PERCENT * BAR_MAX_SHARE)}%` }}
            />
          </li>
        ))}
      </ol>
      <p className="text-xs text-fg-muted">{t("chartNote", { longest: intervalText(longest) })}</p>
    </div>
  );
}
