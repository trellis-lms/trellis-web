"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import type { CalendarDay, DayAnswer, ReviewCard } from "@/entities/learning/review/review.types";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatTime } from "@/shared/lib/format";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { formatDayKey } from "../shared/formatDayKey";
import { DAY_PANEL_WIDTH, RATING_BADGES } from "./reviewHome.constants";

const DAY_FULL: Intl.DateTimeFormatOptions = {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
};
const ROW_STYLE = "flex min-w-0 items-center justify-between gap-3 py-2.5 text-sm";
const SKELETON_ROWS = 4;

/** One list of the panel, read a page at a time. */
export type DayList<T> = {
  /** Null while the first page loads. */
  items: readonly T[] | null;
  /** The first page could not be read. */
  error: string | null;
  hasMore: boolean;
  isLoadingMore: boolean;
  moreFailed: boolean;
  onMore: () => void;
  onRetry: () => void;
};

type Props = {
  day: CalendarDay;
  today: string;
  zone: string;
  answers: DayList<DayAnswer>;
  due: DayList<Pick<ReviewCard, "id" | "surface" | "meaning">>;
  onClose: () => void;
};

/** One day of the calendar: the answers given on a past day, the cards falling due on a coming one (today shows both). */
export function DayPanel({ day, today, zone, answers, due, onClose }: Props) {
  const t = useTranslations("learnerReview.calendar"),
    tRatings = useTranslations("learnerReview.session.ratings"),
    locale = useLocale() as Locale;
  const title = formatDayKey(day.day, locale, DAY_FULL);
  return (
    <Drawer
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      label={title}
      width={DAY_PANEL_WIDTH}
    >
      <DrawerHeader title={title} onOpenChange={(open) => (open ? undefined : onClose())} />
      <div className="flex min-w-0 flex-col gap-6 px-4 pb-6">
        {day.day <= today ? (
          <DaySection
            title={t("answersTitle", { count: day.total })}
            emptyText={t("noAnswers")}
            list={answers}
            rowKey={(answer) => answer.id}
            renderRow={(answer) => (
              <>
                {answer.cardId ? (
                  <Link
                    href={LEARNING_ROUTES.reviewWord(answer.cardId)}
                    className="min-w-0 truncate font-medium text-fg-brand hover:underline"
                  >
                    {answer.word}
                  </Link>
                ) : (
                  // A deleted card's answers stay in the history, with nothing to open.
                  <span className="min-w-0 truncate font-medium">{answer.word}</span>
                )}
                <span className="flex shrink-0 items-center gap-2 text-xs text-fg-muted">
                  <Badge variant={RATING_BADGES[answer.rating]} label={tRatings(answer.rating)} />
                  {formatTime(answer.reviewedAt, locale, zone)}
                </span>
              </>
            )}
          />
        ) : null}
        {day.due !== null ? (
          <DaySection
            title={t("dueTitle", { count: day.due })}
            emptyText={t("noDue")}
            list={due}
            rowKey={(card) => card.id}
            renderRow={(card) => (
              <>
                <Link
                  href={LEARNING_ROUTES.reviewWord(card.id)}
                  className="min-w-0 truncate font-medium text-fg-brand hover:underline"
                >
                  {card.surface}
                </Link>
                <span className="min-w-0 truncate text-xs text-fg-muted">{card.meaning}</span>
              </>
            )}
          />
        ) : null}
      </div>
    </Drawer>
  );
}

function DaySection<T>({
  title,
  emptyText,
  list,
  rowKey,
  renderRow,
}: {
  title: string;
  emptyText: string;
  list: DayList<T>;
  rowKey: (item: T) => string;
  renderRow: (item: T) => ReactNode;
}) {
  const t = useTranslations("learnerReview.calendar");
  let body;
  if (list.error !== null) {
    body = (
      <ErrorState
        title={t("listFailed")}
        description={list.error}
        retryLabel={t("retry")}
        onRetry={list.onRetry}
      />
    );
  } else if (!list.items) {
    body = (
      <div role="status" aria-busy="true" aria-label={t("loading")} className="flex flex-col gap-2">
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <Skeleton key={index} className="h-8 w-full rounded-control" />
        ))}
      </div>
    );
  } else if (!list.items.length) {
    body = <p className="text-sm text-fg-muted">{emptyText}</p>;
  } else {
    body = (
      <>
        <ul className="divide-y divide-border">
          {list.items.map((item) => (
            <li key={rowKey(item)} className={ROW_STYLE}>
              {renderRow(item)}
            </li>
          ))}
        </ul>
        {list.moreFailed ? (
          <p role="alert" className="text-sm text-danger">
            {t("moreFailed")}
          </p>
        ) : null}
        {list.hasMore ? (
          <span className="self-center">
            <Button
              variant="secondary"
              size="sm"
              label={t("more")}
              isLoading={list.isLoadingMore}
              onClick={list.onMore}
            />
          </span>
        ) : null}
      </>
    );
  }
  return (
    <section aria-label={title} className="flex min-w-0 flex-col gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {body}
    </section>
  );
}
