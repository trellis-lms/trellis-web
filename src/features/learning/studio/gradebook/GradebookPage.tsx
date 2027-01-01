"use client";
import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { filterGradebook, gradebookRows } from "@/entities/instructor/gradebook/gradebook.selectors";
import { gradebookFigures } from "@/entities/instructor/gradebook/gradebook.utils";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { Download } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { GradebookFigures } from "./GradebookFigures";
import { GradebookFilterBar } from "./GradebookFilterBar";
import { GradebookTable } from "./GradebookTable";
import { useGradebookFilters } from "./useGradebookFilters";

const GradebookExportDialog = dynamic(
  () => import("./GradebookExportDialog").then((module) => module.GradebookExportDialog),
  { loading: () => null },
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
  // Every row before filtering, so the lists offer every class and exam there is.
  const classes = [...new Map(rows.map((row) => [row.classKey, row.className ?? t("linkClass")]))].map(
    ([value, label]) => ({ value, label }),
  );
  const exams = [...new Map(rows.map((row) => [row.roundId, row.exam]))].map(([value, label]) => ({
    value,
    label,
    classKeys: rows.filter((row) => row.roundId === value).map((row) => row.classKey),
  }));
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
          <GradebookFilterBar classes={classes} exams={exams} filters={filters} write={write} clear={clear} />
          {shown.length ? (
            <>
              <GradebookFigures figures={gradebookFigures(shown)} />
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
