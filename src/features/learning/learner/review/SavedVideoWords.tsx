"use client";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { REVIEW_STATES } from "@/entities/learning/review/review.constants";
import type { ReviewCard } from "@/entities/learning/review/review.types";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDateTime } from "@/shared/lib/format";
import { Clapperboard } from "@/ui/icons/lucide";

const SHOWN_CARDS = 12;

export type SavedWordRow = { card: ReviewCard; lessonTitle: string | null; assignmentId: string | null };

/** Cards made from saved words: the sentence each came from, its state and when it comes back. */
export function SavedVideoWords({ rows, now, total }: { rows: SavedWordRow[]; now: string; total: number }) {
  const t = useTranslations("learnerReview.words"),
    locale = useLocale() as Locale;
  // With nothing saved, the review card above already says how to start; a second empty state repeats it.
  if (!rows.length) return null;
  return (
    <section className="min-w-0 space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
      </div>
      <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
        {rows.slice(0, SHOWN_CARDS).map(({ card, lessonTitle, assignmentId }) => (
          <li
            key={card.id}
            className="flex min-w-0 flex-col gap-2 rounded-card border border-border bg-surface p-4"
          >
            <p className="min-w-0 break-words">
              <span className="text-lg font-semibold">{card.surface}</span>
              {card.meaning ? <span className="text-sm text-fg-muted"> · {card.meaning}</span> : null}
            </p>
            <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
              <Badge variant="neutral" label={t(`states.${card.state}`)} />
              {card.state === REVIEW_STATES.NEW || card.state === REVIEW_STATES.SUSPENDED
                ? null
                : card.due <= now
                  ? t("dueNow")
                  : t("dueAt", { date: formatDateTime(card.due, locale) })}
            </p>
            {card.sources[0] ? (
              <p className="rounded-control bg-canvas px-3 py-2 text-sm break-words text-fg-muted">
                {card.sources[0].text}
              </p>
            ) : null}
            {/* The lesson page carries the video player's security headers, which only a new document picks up. */}
            {lessonTitle && assignmentId ? (
              <a
                href={getPathname({ href: LEARNING_ROUTES.videoAssignment(assignmentId), locale })}
                className="mt-auto flex min-w-0 items-center gap-2 text-xs font-medium text-fg-brand hover:underline"
              >
                <Icon icon={Clapperboard} size="sm" color="secondary" />
                <span className="truncate">{lessonTitle}</span>
              </a>
            ) : null}
          </li>
        ))}
      </ul>
      {total > SHOWN_CARDS ? (
        <p className="text-sm text-fg-muted">{t("more", { shown: SHOWN_CARDS, total })}</p>
      ) : null}
    </section>
  );
}
