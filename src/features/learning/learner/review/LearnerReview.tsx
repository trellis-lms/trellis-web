"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { IconTile } from "@/ui/primitives/IconTile";
import { Bookmark, CalendarClock, CircleCheck, Layers, RotateCcw } from "@/ui/icons/lucide";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDateTime } from "@/shared/lib/format";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import { MATURE_INTERVAL_DAYS, MS_PER_DAY, REVIEW_STATES } from "@/entities/learning/review/review.constants";
import {
  dayQueue,
  learnerCards,
  learnerLogs,
  queueCounts,
} from "@/entities/learning/review/review.selectors";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { ExamGames } from "./ExamGames";
import { ExamsToRevisit } from "./ExamsToRevisit";
import { RecallHistory } from "./RecallHistory";
import { SavedVideoWords, type SavedWordRow } from "./SavedVideoWords";

const DUE_PREVIEW = 8;
const WEEK_MS = 7 * MS_PER_DAY;

/**
 * The student's review: the words they saved in video lessons come back as cards on a schedule, next
 * to the released papers worth rereading. Answering happens on the session page, not here.
 */
export function LearnerReview() {
  const t = useTranslations("learnerReview"),
    locale = useLocale() as Locale,
    preview = useOptionalInstructorPreview();

  const learnerId = preview?.learnerIdentity.id ?? "";
  const now = preview?.classNow ?? "";
  const store = preview?.model;
  const cards = store ? learnerCards(store, learnerId) : [];
  const queue = store ? dayQueue(store, learnerId, now, { zone: viewerTimeZone() }) : [];
  const counts = queueCounts(queue);
  const due = counts.learning + counts.review;
  const logs = store ? learnerLogs(store, learnerId) : [];
  const weekAgo = now ? new Date(Date.parse(now) - WEEK_MS).toISOString() : "";
  const next = cards
    .filter(
      (card) => card.state !== REVIEW_STATES.NEW && card.state !== REVIEW_STATES.SUSPENDED && card.due > now,
    )
    .toSorted((a, b) => a.due.localeCompare(b.due))[0];
  const rows: SavedWordRow[] = cards
    .toSorted((a, b) => a.due.localeCompare(b.due))
    .map((card) => {
      const lessonId = card.sources[0]?.lessonId;
      const lesson = store?.videoLessons.find((item) => item.id === lessonId);
      const assignment = store?.videoAssignments.find((item) => item.lessonId === lessonId);
      return { card, lessonTitle: lesson?.title ?? null, assignmentId: assignment?.id ?? null };
    });
  const stats = [
    { key: "due", icon: RotateCcw, tone: "bg-info-subtle", value: due },
    { key: "words", icon: Bookmark, tone: "bg-canvas", value: cards.length },
    {
      key: "known",
      icon: CircleCheck,
      tone: "bg-success-subtle",
      value: cards.filter(
        (card) => card.state === REVIEW_STATES.REVIEW && card.scheduledDays >= MATURE_INTERVAL_DAYS,
      ).length,
    },
    {
      key: "week",
      icon: CalendarClock,
      tone: "bg-warning-subtle",
      value: logs.filter((item) => item.reviewedAt >= weekAgo).length,
    },
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </header>

      {!preview ? (
        <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
      ) : (
        <>
          <section aria-label={t("statsLabel")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(({ key, icon, tone, value }) => (
              <div
                key={key}
                className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4"
              >
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tone}`}>
                  <Icon icon={icon} size="md" color="primary" />
                </span>
                <span className="min-w-0">
                  <span className="block text-2xl leading-none font-semibold">{value}</span>
                  <span className="mt-1 block text-xs text-fg-muted">{t(`stats.${key}`)}</span>
                </span>
              </div>
            ))}
          </section>

          <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
            <div className="flex min-w-0 flex-col gap-6">
              <section className="rounded-card border border-border bg-surface p-5">
                {!cards.length ? (
                  <EmptyState title={t("emptyLibrary")} description={t("emptyLibraryNote")} />
                ) : !queue.length ? (
                  <EmptyState
                    title={t("noDue")}
                    description={
                      next ? t("noDueNote", { date: formatDateTime(next.due, locale) }) : t("noDueNone")
                    }
                  />
                ) : (
                  <div className="flex min-w-0 flex-col gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <IconTile icon={Layers} className="bg-info-subtle" />
                      <div className="min-w-0">
                        <h2 className="text-lg font-semibold">
                          {t("todayCount", { due, fresh: counts.new })}
                        </h2>
                        <p className="mt-1 text-sm text-fg-muted">{t("startNote")}</p>
                      </div>
                    </div>
                    <ul aria-label={t("dueTerms")} className="flex min-w-0 flex-wrap gap-2">
                      {queue.slice(0, DUE_PREVIEW).map((card) => (
                        <li
                          key={card.id}
                          className="max-w-full truncate rounded-control border border-border bg-canvas px-3 py-1.5 text-sm font-medium"
                        >
                          {card.surface}
                        </li>
                      ))}
                      {queue.length > DUE_PREVIEW ? (
                        <li className="px-1 py-1.5 text-sm text-fg-muted">
                          {t("moreDue", { count: queue.length - DUE_PREVIEW })}
                        </li>
                      ) : null}
                    </ul>
                    <span className="self-start">
                      <Button variant="primary" label={t("start")} href={LEARNING_ROUTES.reviewSession()} />
                    </span>
                  </div>
                )}
              </section>
              <SavedVideoWords rows={rows} now={now} total={rows.length} />
              <ExamsToRevisit />
            </div>
            <RecallHistory logs={logs} now={now} />
          </div>
          <ExamGames />
        </>
      )}
    </div>
  );
}
