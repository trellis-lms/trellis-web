"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { answersOnDay, cardsDueOnDay } from "@/entities/learning/review/review.stats";
import type { ReviewStore } from "@/entities/learning/review/review.types";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatTime } from "@/shared/lib/format";
import { studyDayOf, findReviewCard } from "@/entities/learning/review/review.selectors";
import { formatDayKey } from "../shared/formatDayKey";
import { DAY_PANEL_PAGE_SIZE, DAY_PANEL_WIDTH, RATING_BADGES } from "./reviewHome.constants";

const DAY_FULL: Intl.DateTimeFormatOptions = {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
};
const ROW_STYLE = "flex min-w-0 items-center justify-between gap-3 py-2.5 text-sm";

type Props = {
  day: string;
  store: ReviewStore;
  learnerId: string;
  now: string;
  zone: string;
  isOpen: boolean;
  onClose: () => void;
};

/** One day of the calendar: the answers given on a past day, the cards falling due on a coming one (today shows both). */
export function DayPanel({ day, store, learnerId, now, zone, isOpen, onClose }: Props) {
  const t = useTranslations("learnerReview.calendar"),
    tRatings = useTranslations("learnerReview.session.ratings"),
    locale = useLocale() as Locale;
  const today = studyDayOf(now, zone);
  const answers = day <= today ? answersOnDay(store, learnerId, day, zone) : [];
  const due = day >= today ? cardsDueOnDay(store, learnerId, day, now, zone) : [];
  const title = formatDayKey(day, locale, DAY_FULL);
  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      label={title}
      width={DAY_PANEL_WIDTH}
    >
      <DrawerHeader title={title} onOpenChange={(open) => (open ? undefined : onClose())} />
      <div className="flex min-w-0 flex-col gap-6 px-4 pb-6">
        {day <= today ? (
          <section
            aria-label={t("answersTitle", { count: answers.length })}
            className="flex min-w-0 flex-col gap-2"
          >
            <h3 className="text-sm font-semibold">{t("answersTitle", { count: answers.length })}</h3>
            {answers.length ? (
              <PagedList items={answers} pageSize={DAY_PANEL_PAGE_SIZE}>
                {(page) => (
                  <ul className="divide-y divide-border">
                    {page.map((log) => (
                      <li key={log.clientReviewId} className={ROW_STYLE}>
                        {findReviewCard(store, learnerId, log.cardId) ? (
                          <Link
                            href={LEARNING_ROUTES.reviewWord(log.cardId)}
                            className="min-w-0 truncate font-medium text-fg-brand hover:underline"
                          >
                            {log.word}
                          </Link>
                        ) : (
                          // A deleted card's answers stay in the history, with nothing to open.
                          <span className="min-w-0 truncate font-medium">{log.word}</span>
                        )}
                        <span className="flex shrink-0 items-center gap-2 text-xs text-fg-muted">
                          <Badge variant={RATING_BADGES[log.rating]} label={tRatings(log.rating)} />
                          {formatTime(log.reviewedAt, locale, zone)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </PagedList>
            ) : (
              <p className="text-sm text-fg-muted">{t("noAnswers")}</p>
            )}
          </section>
        ) : null}
        {day >= today ? (
          <section aria-label={t("dueTitle", { count: due.length })} className="flex min-w-0 flex-col gap-2">
            <h3 className="text-sm font-semibold">{t("dueTitle", { count: due.length })}</h3>
            {due.length ? (
              <PagedList items={due} pageSize={DAY_PANEL_PAGE_SIZE}>
                {(page) => (
                  <ul className="divide-y divide-border">
                    {page.map((card) => (
                      <li key={card.id} className={ROW_STYLE}>
                        <Link
                          href={LEARNING_ROUTES.reviewWord(card.id)}
                          className="min-w-0 truncate font-medium text-fg-brand hover:underline"
                        >
                          {card.surface}
                        </Link>
                        <span className="min-w-0 truncate text-xs text-fg-muted">{card.meaning}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </PagedList>
            ) : (
              <EmptyState title={t("noDue")} />
            )}
          </section>
        ) : null}
      </div>
    </Drawer>
  );
}
