"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import type { GradebookFilters, GradebookRow } from "@/entities/instructor/gradebook/gradebook.types";
import type { Locale } from "@/i18n/routing";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { dayKey, formatDateTime, formatNumber } from "@/shared/lib/format";
import { normalizeAnswer } from "@/shared/lib/normalizeAnswer";
import type { SheetCell } from "@/shared/lib/xlsx";
import { classSheet, examSheet } from "./gradebookSheet";

const WHOLE_CLASS = "class";
const PREVIEW_STUDENTS = 4;
const DIALOG_WIDTH = 820;
const DIALOG_MAX_HEIGHT = "88dvh";
const REVOKE_AFTER_MS = 10_000;
const fileWord = (text: string) =>
  normalizeAnswer(text)
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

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
    locale = useLocale() as Locale,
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
  const table = sheet.rows.slice(sheet.frozenRows - 1);
  const close = (open: boolean) => {
    if (!open) onClose();
  };
  const show = ({ value }: SheetCell) => {
    if (value instanceof Date) return formatDateTime(value.toISOString(), locale);
    return typeof value === "number" ? formatNumber(value, locale) : value;
  };

  async function download() {
    const { writeXlsx, XLSX_TYPE } = await import("@/shared/lib/xlsx");
    const file = `${[t("sheet.file"), fileWord(className), isWholeClass ? "" : fileWord(chosen[0]?.exam ?? ""), dayKey(exportedAt.toISOString())].filter(Boolean).join("_")}.xlsx`;
    const url = URL.createObjectURL(new Blob([writeXlsx(sheet)], { type: XLSX_TYPE }));
    const link = document.createElement("a");
    link.href = url;
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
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
            <figure className="min-w-0 space-y-2">
              <div className="overflow-x-auto rounded-control border border-border">
                <table className="w-full text-left text-xs">
                  <caption className="sr-only">{t("dialog.preview")}</caption>
                  <thead className="bg-info-subtle">
                    <tr>
                      {table[0]?.map((cell, i) => (
                        <th
                          key={i}
                          scope="col"
                          className="border-r border-border px-2 py-2 font-semibold whitespace-nowrap last:border-r-0"
                        >
                          {show(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.slice(1, 1 + Math.min(PREVIEW_STUDENTS, students)).map((cells, row) => (
                      <tr key={row} className="border-t border-border">
                        {cells.map((cell, i) => (
                          <td
                            key={i}
                            className="border-r border-border px-2 py-2 whitespace-nowrap tabular-nums last:border-r-0"
                          >
                            {show(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <figcaption className="text-xs text-fg-muted">
                {t("dialog.previewNote", { count: Math.max(0, students - PREVIEW_STUDENTS) })}
              </figcaption>
            </figure>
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
