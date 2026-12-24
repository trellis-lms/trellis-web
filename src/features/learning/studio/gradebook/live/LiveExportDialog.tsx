"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { toGradebookQuery, toGradebookRow } from "@/entities/gradebook/gradebook.mappers";
import {
  useExportGradebook,
  useGradebook,
  useGradebookFigures,
} from "@/entities/gradebook/gradebook.queries";
import type { GradebookFilters, GradebookRow } from "@/entities/instructor/gradebook/gradebook.types";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { downloadSheet } from "../downloadSheet";
import type { GradebookChoice, GradebookExamChoice } from "../GradebookFilterBar";
import { classSheet, examSheet } from "../gradebookSheet";
import { SheetPreview } from "../SheetPreview";
import { useGradebookErrorText } from "./useGradebookErrorText";

const WHOLE_CLASS = "class";
const PREVIEW_STUDENTS = 4;
const DIALOG_WIDTH = 820;
const DIALOG_MAX_HEIGHT = "88dvh";

/**
 * Picks a class and either one exam or all of them. The preview reads the first page of the list; the
 * file asks the server for every row, which is the step the server writes down.
 */
export function LiveExportDialog({
  classes,
  exams,
  filters,
  onClose,
}: {
  classes: readonly GradebookChoice[];
  exams: readonly GradebookExamChoice[];
  filters: GradebookFilters;
  onClose: () => void;
}) {
  const t = useTranslations("gradebook"),
    errorText = useGradebookErrorText(),
    toast = useAppToast(),
    user = useAuthenticatedUser();
  const filteredExam = exams.find((exam) => exam.value === filters.roundId);
  const [classKey, setClassKey] = useState(
    filters.classKey ?? filteredExam?.classKeys[0] ?? classes[0]?.value ?? "",
  );
  const [scope, setScope] = useState(filters.roundId ?? WHOLE_CLASS);
  const [openedAt] = useState(() => new Date());
  const ofClass = exams.filter((exam) => exam.classKeys.includes(classKey));
  const isWholeClass = !ofClass.some((exam) => exam.value === scope);
  const className = classes.find((entry) => entry.value === classKey)?.label ?? "";
  const query = toGradebookQuery({ ...filters, classKey, roundId: isWholeClass ? undefined : scope });
  const isReady = Boolean(classKey);
  const firstRows = useGradebook(query, { enabled: isReady }),
    figures = useGradebookFigures(query, { enabled: isReady }),
    exportRows = useExportGradebook();
  const isChanging = firstRows.isPlaceholderData || figures.isPlaceholderData;
  const count = figures.data?.rows ?? 0;
  const sheetOf = (rows: readonly GradebookRow[], teacher: string, exportedAt: Date) =>
    (isWholeClass ? classSheet : examSheet)(t, rows, { className, teacher, exportedAt });
  const preview = firstRows.data?.pages[0]?.items.map(toGradebookRow) ?? [];
  const students = new Set(preview.map((row) => row.studentKey)).size;
  const close = (open: boolean) => {
    if (!open) onClose();
  };

  function download() {
    exportRows.mutate(query, {
      onSuccess: async (file) => {
        const rows = file.rows.map(toGradebookRow);
        const name = await downloadSheet(sheetOf(rows, file.teacherName, new Date(file.exportedAt)), [
          t("sheet.file"),
          className,
          isWholeClass ? "" : (rows[0]?.exam ?? ""),
        ]);
        toast({ body: t("dialog.done", { file: name }) });
        onClose();
      },
    });
  }

  return (
    <Dialog isOpen onOpenChange={close} purpose="form" width={DIALOG_WIDTH} maxHeight={DIALOG_MAX_HEIGHT}>
      <DialogHeader title={t("dialog.title")} onOpenChange={close} />
      <section className="flex min-w-0 flex-col gap-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Selector
            label={t("filters.class")}
            placeholder={t("dialog.pickClass")}
            value={classKey}
            options={[...classes]}
            onChange={setClassKey}
          />
          <Selector
            label={t("dialog.scope")}
            value={isWholeClass ? WHOLE_CLASS : scope}
            options={[
              { value: WHOLE_CLASS, label: t("dialog.wholeClass") },
              ...ofClass.map(({ value, label }) => ({ value, label })),
            ]}
            onChange={setScope}
          />
        </div>
        {firstRows.isError || figures.isError ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(firstRows.error ?? figures.error)}
          </p>
        ) : isReady && (!firstRows.data || !figures.data) ? (
          <Skeleton height={160} />
        ) : count ? (
          <div aria-busy={isChanging} className="flex min-w-0 flex-col gap-4">
            <p className="text-sm text-fg-muted">{t("dialog.rowsNote", { count })}</p>
            <SheetPreview
              sheet={sheetOf(preview, user?.displayName ?? "", openedAt)}
              shownRows={Math.min(PREVIEW_STUDENTS, students)}
              note={
                firstRows.data?.pages[0]?.hasNext
                  ? t("dialog.firstRows")
                  : t("dialog.previewNote", { count: Math.max(0, students - PREVIEW_STUDENTS) })
              }
            />
          </div>
        ) : (
          <p className="text-sm text-fg-muted">{t("dialog.empty")}</p>
        )}
        {exportRows.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(exportRows.error)}
          </p>
        ) : null}
        <span className="flex justify-end gap-2">
          <Button variant="secondary" label={t("dialog.cancel")} onClick={onClose} />
          <Button
            variant="primary"
            label={t("dialog.download")}
            isLoading={exportRows.isPending}
            isDisabled={!count || isChanging}
            onClick={download}
          />
        </span>
      </section>
    </Dialog>
  );
}
