"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import type { GradebookFilters, GradebookRow } from "@/entities/instructor/gradebook/gradebook.types";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { downloadSheet } from "./downloadSheet";
import { classSheet, examSheet } from "./gradebookSheet";
import { SheetPreview } from "./SheetPreview";

const WHOLE_CLASS = "class";
const PREVIEW_STUDENTS = 4;
const DIALOG_WIDTH = 820;
const DIALOG_MAX_HEIGHT = "88dvh";

/** Picks a class and either one exam or all of them, shows the sheet, then downloads it. */
export function GradebookExportDialog({
  rows,
  filters,
  teacher,
  onClose,
}: {
  /** The rows the filters show: the file never holds more. */
  rows: readonly GradebookRow[];
  filters: GradebookFilters;
  teacher: string;
  onClose: () => void;
}) {
  const t = useTranslations("gradebook"),
    toast = useAppToast();
  const classes = [...new Map(rows.map((row) => [row.classKey, row.className ?? t("linkClass")]))];
  const [classKey, setClassKey] = useState(classes[0]?.[0] ?? "");
  const [scope, setScope] = useState(filters.roundId ?? WHOLE_CLASS);
  const [exportedAt] = useState(() => new Date());
  const inClass = rows.filter((row) => row.classKey === classKey);
  const exams = [...new Map(inClass.map((row) => [row.roundId, row.exam]))];
  const isWholeClass = !exams.some(([roundId]) => roundId === scope);
  const chosen = isWholeClass ? inClass : inClass.filter((row) => row.roundId === scope);
  const className = classes.find(([key]) => key === classKey)?.[1] ?? "";
  const head = { className, teacher, exportedAt };
  const sheet = isWholeClass ? classSheet(t, chosen, head) : examSheet(t, chosen, head);
  const students = new Set(chosen.map((row) => row.studentKey)).size;
  const close = (open: boolean) => {
    if (!open) onClose();
  };
  async function download() {
    const file = await downloadSheet(sheet, [
      t("sheet.file"),
      className,
      isWholeClass ? "" : (chosen[0]?.exam ?? ""),
    ]);
    toast({ body: t("dialog.done", { file }) });
    onClose();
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
            options={classes.map(([value, label]) => ({ value, label }))}
            onChange={setClassKey}
          />
          <Selector
            label={t("dialog.scope")}
            value={isWholeClass ? WHOLE_CLASS : scope}
            options={[
              { value: WHOLE_CLASS, label: t("dialog.wholeClass") },
              ...exams.map(([value, label]) => ({ value, label })),
            ]}
            onChange={setScope}
          />
        </div>
        {students ? (
          <>
            <p className="text-sm text-fg-muted">{t("dialog.note", { count: students })}</p>
            <SheetPreview
              sheet={sheet}
              shownRows={Math.min(PREVIEW_STUDENTS, students)}
              note={t("dialog.previewNote", { count: Math.max(0, students - PREVIEW_STUDENTS) })}
            />
          </>
        ) : (
          <p className="text-sm text-fg-muted">{t("dialog.empty")}</p>
        )}
        <span className="flex justify-end gap-2">
          <Button variant="secondary" label={t("dialog.cancel")} onClick={onClose} />
          <Button
            variant="primary"
            label={t("dialog.download")}
            isDisabled={!students}
            onClick={() => void download()}
          />
        </span>
      </section>
    </Dialog>
  );
}
