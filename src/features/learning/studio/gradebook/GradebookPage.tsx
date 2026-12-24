"use client";
import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  gradebookFigures,
  gradebookRows,
  filterGradebook,
} from "@/entities/instructor/gradebook/gradebook.selectors";
import type { GradebookRow } from "@/entities/instructor/gradebook/gradebook.types";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatNumber } from "@/shared/lib/format";
import { Download } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { GradebookFilterBar } from "./GradebookFilterBar";
import { GradebookTable } from "./GradebookTable";
import { useGradebookFilters } from "./useGradebookFilters";

const GradebookExportDialog = dynamic(() =>
  import("./GradebookExportDialog").then((module) => module.GradebookExportDialog),
);
const PAGE_SIZE = 20;

/** Every student's score in every assigned exam: search, filter, and download what is shown. */
export function GradebookPage() {
  const t = useTranslations("gradebook"),
    preview = useInstructorPreview(),
    user = useAuthenticatedUser(),
    { filters, write, clear } = useGradebookFilters();
  const [isExporting, setIsExporting] = useState(false);
  const rows = useMemo(
    () => gradebookRows(preview.model, preview.persona, preview.userId),
    [preview.model, preview.persona, preview.userId],
  );
  const shown = filterGradebook(rows, filters);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        </div>
        {rows.length ? (
          <Button
            variant="primary"
            icon={<Download />}
            label={t("export")}
            isDisabled={!shown.length}
            onClick={() => setIsExporting(true)}
          />
        ) : null}
      </header>
      {rows.length ? (
        <>
          <GradebookFilterBar rows={rows} filters={filters} write={write} clear={clear} />
          {shown.length ? (
            <>
              <Figures rows={shown} />
              {/* A new filter starts again from the first page. */}
              <PagedList key={JSON.stringify(filters)} items={shown} pageSize={PAGE_SIZE}>
                {(page) => <GradebookTable rows={page} />}
              </PagedList>
            </>
          ) : (
            <EmptyState
              title={t("empty.noMatch")}
              description={t("empty.noMatchNote")}
              actions={<Button variant="secondary" label={t("filters.clear")} onClick={clear} />}
            />
          )}
        </>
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
        <GradebookExportDialog
          rows={shown}
          filters={filters}
          teacher={user?.displayName ?? ""}
          onClose={() => setIsExporting(false)}
        />
      ) : null}
    </div>
  );
}

function Figures({ rows }: { rows: readonly GradebookRow[] }) {
  const t = useTranslations("gradebook"),
    locale = useLocale() as Locale;
  const figures = gradebookFigures(rows);
  const number = (value: number) => formatNumber(value, locale);
  const items = [
    [t("figures.handedIn"), t("figures.ofTotal", { count: figures.handedIn, total: figures.rows })],
    [
      t("figures.average"),
      figures.average === null ? t("none") : t("figures.ofTen", { score: number(figures.average) }),
    ],
    [
      t("figures.range"),
      figures.lowest === null || figures.highest === null
        ? t("none")
        : t("figures.between", { lowest: number(figures.lowest), highest: number(figures.highest) }),
    ],
    [t("figures.toMark"), number(figures.toMark)],
  ];
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm" aria-label={t("figures.label")}>
      {items.map(([label, value]) => (
        <span key={label} className="flex items-baseline gap-2">
          <dt className="text-fg-muted">{label}</dt>
          <dd className="font-semibold tabular-nums">{value}</dd>
        </span>
      ))}
    </dl>
  );
}
