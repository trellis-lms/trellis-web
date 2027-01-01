"use client";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useClasses } from "@/entities/classes/classes.queries";
import { ROUND_STATES } from "@/entities/examRounds/examRounds.constants";
import { useRounds } from "@/entities/examRounds/examRounds.queries";
import type { RoundState } from "@/entities/examRounds/examRounds.types";
import { toGradebookQuery, toGradebookRow } from "@/entities/gradebook/gradebook.mappers";
import { useGradebook, useGradebookFigures } from "@/entities/gradebook/gradebook.queries";
import type { GradebookFiguresDto } from "@/entities/gradebook/gradebook.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Download } from "@/ui/icons/lucide";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { GradebookFigures } from "../GradebookFigures";
import { GradebookFilterBar } from "../GradebookFilterBar";
import { GradebookTable } from "../GradebookTable";
import { useGradebookFilters } from "../useGradebookFilters";
import { useGradebookErrorText } from "./useGradebookErrorText";

const LiveExportDialog = dynamic(
  () => import("./LiveExportDialog").then((module) => module.LiveExportDialog),
  { loading: () => null },
);
const LOADING_HEIGHT = 320;
/** Rounds the gradebook has rows for: their students have been given the exam. */
const GIVEN: readonly RoundState[] = [ROUND_STATES.OPEN, ROUND_STATES.CLOSED, ROUND_STATES.ARCHIVED];

const toFigures = (figures: GradebookFiguresDto) => ({
  rows: figures.rows ?? 0,
  handedIn: figures.handedIn ?? 0,
  toMark: figures.waiting ?? 0,
  average: figures.average ?? null,
  highest: figures.highest ?? null,
  lowest: figures.lowest ?? null,
});

/** Every student's score in every assigned exam, searched, filtered, counted and paged by the server. */
export function LiveGradebookPage() {
  const t = useTranslations("gradebook"),
    errorText = useGradebookErrorText();
  const { filters, write, clear } = useGradebookFilters();
  const [isExporting, setIsExporting] = useState(false);
  // Typing changes the address at once; the request follows when the keys pause.
  const query = toGradebookQuery({ ...filters, q: useDebouncedValue(filters.q) });
  const isRangeWrong = filters.min !== undefined && filters.max !== undefined && filters.min > filters.max;
  const rows = useGradebook(query, { enabled: !isRangeWrong }),
    figures = useGradebookFigures(query, { enabled: !isRangeWrong });
  const pager = useCursorPages(rows, query);
  const items = isRangeWrong ? [] : pager.items;
  // The file is written for one class, so there is none to write while classes are off.
  const isClassesOpen = useIsAreaOpen(AREA_SWITCHES.CLASSES);
  const classes = useClasses({ archived: false }),
    rounds = useRounds({});
  useAllPages(classes);
  useAllPages(rounds);
  const classChoices = (classes.data?.pages.flatMap((page) => page.items) ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));
  const examChoices = (rounds.data?.pages.flatMap((page) => page.items) ?? [])
    .filter((item) => GIVEN.includes(item.state))
    .map((item) => ({ value: item.id, label: item.name, classKeys: item.classes.map((entry) => entry.id) }));
  const isFiltered = Object.values(filters).some((value) => value !== undefined);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        </div>
        {items?.length && isClassesOpen ? (
          <Button
            variant="primary"
            icon={<Download />}
            label={t("export")}
            onClick={() => setIsExporting(true)}
          />
        ) : null}
      </header>
      {isFiltered || items?.length ? (
        <GradebookFilterBar
          classes={classChoices}
          exams={examChoices}
          filters={filters}
          write={write}
          clear={clear}
        />
      ) : null}
      {items?.length ? (
        <section aria-busy={rows.isFetching} className="flex min-w-0 flex-col gap-5">
          {figures.data ? <GradebookFigures figures={toFigures(figures.data)} /> : null}
          <GradebookTable rows={items.map(toGradebookRow)} />
          <CursorPager pager={pager} />
        </section>
      ) : rows.isError && !isRangeWrong ? (
        <ErrorState
          title={t("loadFailed")}
          description={errorText(rows.error)}
          retryLabel={t("retry")}
          onRetry={() => void rows.refetch()}
        />
      ) : !items ? (
        <div role="status" aria-label={t("loading")}>
          <Skeleton height={LOADING_HEIGHT} />
        </div>
      ) : isFiltered ? (
        <EmptyState
          title={t("empty.noMatch")}
          description={t("empty.noMatchNote")}
          actions={<Button variant="secondary" label={t("filters.clear")} onClick={clear} />}
        />
      ) : (
        <EmptyState
          title={t("empty.title")}
          description={t("empty.note")}
          actions={
            <Button variant="primary" label={t("empty.action")} href={STUDIO_ROUTES.studioAssessments} />
          }
        />
      )}
      {isExporting ? (
        <LiveExportDialog
          classes={classChoices}
          exams={examChoices}
          filters={filters}
          onClose={() => setIsExporting(false)}
        />
      ) : null}
    </div>
  );
}
