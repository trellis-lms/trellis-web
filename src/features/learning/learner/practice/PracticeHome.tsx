"use client";

import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useReviewProgress } from "@/entities/learning/review/review.queries";
import { usePracticeSets, usePracticeSummary } from "@/entities/learning/selfStudy/selfStudy.queries";
import type { PracticeSetListItem } from "@/entities/learning/selfStudy/selfStudy.types";
import { useIntroFilms } from "@/features/onboarding/shared/useIntroFilms";
import { INTRO_FILMS } from "@/shared/constants/introVideo.constants";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { formatTimeAgo } from "@/shared/lib/format";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ChevronRight, CircleCheck, Flame, NotebookPen, Plus, Trophy } from "@/ui/icons/lucide";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton, RowsSkeleton } from "@/ui/loading/SkeletonBlocks";
import { OverviewSkeleton } from "@/ui/loading/SkeletonShapes";

/** Shown for a figure that could not be read. */
const NO_VALUE = "—";

// Replaying released papers brings the game code; it loads after the student's own list.
const ReplayExams = dynamic(() => import("./ReplayExams").then((mod) => mod.ReplayExams), {
  ssr: false,
  loading: () => (
    <LoadingRegion>
      <RowsSkeleton count={2} />
    </LoadingRegion>
  ),
});

// Only a student with no set yet sees it.
const IntroVideo = dynamic(
  () => import("@/features/onboarding/shared/IntroVideo").then((m) => m.IntroVideo),
  {
    ssr: false,
    loading: () => (
      <LoadingRegion>
        <BlockSkeleton className="aspect-video w-full max-w-2xl self-center" />
      </LoadingRegion>
    ),
  },
);

/**
 * The student's own question sets, the one practised last first, with what each one stands at;
 * under them, the released papers they can replay. Nobody else sees the sets.
 */
export function PracticeHome() {
  const t = useTranslations("selfStudy"),
    tRoot = useTranslations(),
    tCommon = useTranslations("common.actions");
  const [query, setQuery] = useState("");
  const needle = useDebouncedValue(query.trim());
  const sets = usePracticeSets(needle, LIST_PAGE_SIZES.ROWS);
  const pager = useCursorPages(sets, needle);
  const summary = usePracticeSummary();
  const progress = useReviewProgress();
  const isStudyOpen = useIsRouteOpen(LEARNING_ROUTES.review);
  const hasFilm = useIntroFilms().includes(INTRO_FILMS.REVIEW);

  const header = (
    <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <div className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </div>
      <Button
        variant="primary"
        label={t("new")}
        icon={<Icon icon={Plus} size="sm" />}
        href={LEARNING_ROUTES.practiceNew}
      />
    </header>
  );

  const failure = (error: unknown, retry: () => void) => (
    <ErrorState
      title={t("loadFailed")}
      description={getApiErrorMessage(error, tRoot)}
      retryLabel={tCommon("retry")}
      onRetry={retry}
    />
  );

  let body;
  if (summary.isError) body = failure(summary.error, () => void summary.refetch());
  else if (!summary.data)
    body = (
      <LoadingRegion>
        <OverviewSkeleton />
      </LoadingRegion>
    );
  else if (!summary.data.sets)
    body = (
      <>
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
        {hasFilm ? <IntroVideo film={INTRO_FILMS.REVIEW} className="max-w-2xl" /> : null}
      </>
    );
  else {
    const stats = [
      { key: "sets", icon: NotebookPen, tone: "bg-info-subtle", value: String(summary.data.sets) },
      {
        key: "mastered",
        icon: CircleCheck,
        tone: "bg-success-subtle",
        value: `${summary.data.mastered}/${summary.data.total}`,
      },
      {
        key: "streak",
        icon: Flame,
        tone: "bg-warning-subtle",
        value: progress.data ? String(progress.data.streak) : NO_VALUE,
      },
    ] as const;
    // The streak comes with the review cards.
    const shownStats = stats.filter((stat) => isStudyOpen || stat.key !== "streak");
    let list;
    if (sets.isError) list = failure(sets.error, () => void sets.refetch());
    else if (!pager.items)
      list = (
        <LoadingRegion>
          <RowsSkeleton count={3} />
        </LoadingRegion>
      );
    else if (!pager.items.length) list = <EmptyState title={t("noMatch")} description={t("noMatchNote")} />;
    else
      list = (
        <div className="flex min-w-0 flex-col gap-3">
          <SetRows items={pager.items} />
          <CursorPager pager={pager} />
        </div>
      );
    body = (
      <>
        <section
          aria-label={t("stats.label")}
          className={`grid gap-3 ${isStudyOpen ? "grid-cols-3" : "grid-cols-2"}`}
        >
          {shownStats.map(({ key, icon, tone, value }) => (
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
        {list}
      </>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {header}
      {body}
      <ReplayExams />
    </div>
  );
}

function SetRows({ items }: { items: readonly PracticeSetListItem[] }) {
  const t = useTranslations("selfStudy"),
    locale = useLocale() as Locale,
    preview = useOptionalInstructorPreview();
  // The sample's class clock stands still, and its practice is dated by it.
  const now = preview ? new Date(preview.classNow) : new Date();
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {items.map((row) => (
        <li key={row.id}>
          <Link
            href={LEARNING_ROUTES.practiceSet(row.id)}
            className="grid min-w-0 gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_12rem_8rem_auto] sm:items-center"
          >
            <span className="min-w-0 space-y-1">
              <span className="block font-semibold break-words">{row.title}</span>
              <span className="block text-xs text-fg-muted">
                {row.subject ? `${row.subject} · ` : ""}
                {t("row.questions", { count: row.questionCount })}
                {" · "}
                {row.lastPractisedAt
                  ? t("row.last", { time: formatTimeAgo(row.lastPractisedAt, locale, now) })
                  : t("row.never")}
              </span>
            </span>
            <span className="flex min-w-0 flex-col gap-1.5">
              <span className="text-xs text-fg-muted">
                {t("row.mastered", {
                  mastered: row.mastered,
                  total: row.questionCount,
                })}
              </span>
              <ProgressBar
                label={t("stats.mastered")}
                isLabelHidden
                value={row.mastered}
                max={Math.max(row.questionCount, 1)}
                variant={row.questionCount && row.mastered === row.questionCount ? "success" : "accent"}
              />
            </span>
            <span className="flex items-center gap-1.5 text-sm">
              <Icon icon={Trophy} size="xsm" color="secondary" />
              {row.bestScore == null ? (
                <span className="text-fg-muted">{t("row.noBest")}</span>
              ) : (
                <span className="font-semibold tabular-nums">{t("row.best", { score: row.bestScore })}</span>
              )}
            </span>
            <span className="hidden sm:block">
              <Icon icon={ChevronRight} size="sm" color="secondary" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
