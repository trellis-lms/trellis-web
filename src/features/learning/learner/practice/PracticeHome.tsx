"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import { streakDays } from "@/entities/learning/review/review.selectors";
import { selfStudyList, selfStudyProgress } from "@/entities/learning/selfStudy/selfStudy.selectors";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatTimeAgo } from "@/shared/lib/format";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import { ChevronRight, CircleCheck, Flame, NotebookPen, Plus, Trophy } from "@/ui/icons/lucide";
import { identifyQuestions } from "@/entities/learning/selfStudy/selfStudy.questions";
import { parseExamText } from "@/entities/learning/examText/examText.parser";

// Replaying released papers brings the game code; it loads after the student's own list.
const ReplayExams = dynamic(() => import("./ReplayExams").then((mod) => mod.ReplayExams), {
  ssr: false,
  loading: () => <ReplaySkeleton />,
});

function ReplaySkeleton() {
  const t = useTranslations("selfStudy");
  return <Skeleton className="h-48 w-full rounded-card" aria-label={t("loading")} />;
}

/**
 * The student's own question sets, the one practised last first, with what each one stands at;
 * under them, the released papers they can replay. Nobody else sees the sets.
 */
export function PracticeHome() {
  const t = useTranslations("selfStudy"),
    locale = useLocale() as Locale,
    preview = useOptionalInstructorPreview();
  const [query, setQuery] = useState("");

  const header = (
    <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <div className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </div>
      {preview ? (
        <Button
          variant="primary"
          label={t("new")}
          icon={<Icon icon={Plus} size="sm" />}
          href={LEARNING_ROUTES.practiceNew}
        />
      ) : null}
    </header>
  );

  if (!preview)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {header}
        <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
      </div>
    );

  const learnerId = learnerMemberId(preview.learnerIdentity.id);
  const rows = selfStudyList(preview.model, learnerId).map((item) => {
    const questions = identifyQuestions(
      parseExamText(item.set.text).questions,
      item.set.questions,
      (index) => `unsaved-${index}`,
    );
    return { ...item, progress: selfStudyProgress(preview.model, learnerId, item.set.id, questions) };
  });
  const needle = query.trim().toLocaleLowerCase(locale);
  const shown = needle
    ? rows.filter((row) => `${row.set.title} ${row.set.subject}`.toLocaleLowerCase(locale).includes(needle))
    : rows;
  const mastered = rows.reduce((sum, row) => sum + row.progress.mastered, 0);
  const total = rows.reduce((sum, row) => sum + row.progress.total, 0);
  const now = new Date(preview.classNow);
  const stats = [
    { key: "sets", icon: NotebookPen, tone: "bg-info-subtle", value: String(rows.length) },
    { key: "mastered", icon: CircleCheck, tone: "bg-success-subtle", value: `${mastered}/${total}` },
    {
      key: "streak",
      icon: Flame,
      tone: "bg-warning-subtle",
      value: String(streakDays(preview.model, learnerId, preview.classNow, viewerTimeZone())),
    },
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {header}
      {!rows.length ? (
        <EmptyState
          icon={<Icon icon={NotebookPen} size="lg" />}
          title={t("emptyTitle")}
          description={t("emptyNote")}
          actions={
            <Button
              variant="primary"
              label={t("emptyAction")}
              icon={<Icon icon={Plus} size="sm" />}
              href={LEARNING_ROUTES.practiceNew}
            />
          }
        />
      ) : (
        <>
          <section aria-label={t("stats.label")} className="grid grid-cols-3 gap-3">
            {stats.map(({ key, icon, tone, value }) => (
              <div
                key={key}
                className="flex min-w-0 flex-col items-start gap-2 rounded-card border border-border bg-surface p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4"
              >
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tone}`}>
                  <Icon icon={icon} size="md" color="primary" />
                </span>
                <span className="min-w-0">
                  <span className="block text-2xl leading-none font-semibold tabular-nums">{value}</span>
                  <span className="mt-1 block text-xs text-fg-muted">{t(`stats.${key}`)}</span>
                </span>
              </div>
            ))}
          </section>
          <div className="max-w-md min-w-0">
            <TextInput
              type="search"
              label={t("search")}
              placeholder={t("searchPlaceholder")}
              value={query}
              onChange={setQuery}
              autoComplete="off"
            />
          </div>
          {!shown.length ? (
            <EmptyState title={t("noMatch")} description={t("noMatchNote")} />
          ) : (
            <PagedList key={needle} items={shown} pageSize={LIST_PAGE_SIZES.ROWS}>
              {(page) => (
                <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                  {page.map((row) => (
                    <li key={row.set.id}>
                      <Link
                        href={LEARNING_ROUTES.practiceSet(row.set.id)}
                        className="grid min-w-0 gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_12rem_8rem_auto] sm:items-center"
                      >
                        <span className="min-w-0 space-y-1">
                          <span className="block font-semibold break-words">{row.set.title}</span>
                          <span className="block text-xs text-fg-muted">
                            {row.set.subject ? `${row.set.subject} · ` : ""}
                            {t("row.questions", { count: row.questions })}
                            {" · "}
                            {row.lastPractisedAt
                              ? t("row.last", { time: formatTimeAgo(row.lastPractisedAt, locale, now) })
                              : t("row.never")}
                          </span>
                        </span>
                        <span className="flex min-w-0 flex-col gap-1.5">
                          <span className="text-xs text-fg-muted">
                            {t("row.mastered", {
                              mastered: row.progress.mastered,
                              total: row.progress.total,
                            })}
                          </span>
                          <ProgressBar
                            label={t("stats.mastered")}
                            isLabelHidden
                            value={row.progress.mastered}
                            max={Math.max(row.progress.total, 1)}
                            variant={
                              row.progress.total && row.progress.mastered === row.progress.total
                                ? "success"
                                : "accent"
                            }
                          />
                        </span>
                        <span className="flex items-center gap-1.5 text-sm">
                          <Icon icon={Trophy} size="xsm" color="secondary" />
                          {row.bestScore === null ? (
                            <span className="text-fg-muted">{t("row.noBest")}</span>
                          ) : (
                            <span className="font-semibold tabular-nums">
                              {t("row.best", { score: row.bestScore })}
                            </span>
                          )}
                        </span>
                        <span className="hidden sm:block">
                          <Icon icon={ChevronRight} size="sm" color="secondary" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </PagedList>
          )}
        </>
      )}
      <ReplayExams />
    </div>
  );
}
