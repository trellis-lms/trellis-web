"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon } from "@astryxdesign/core/Icon";
import { EXAM_QUESTION_TYPES as Q } from "@/entities/learning/examText/examText.constants";
import type { ExamDraft } from "@/entities/learning/examText/examText.types";
import { CircleCheck, TriangleAlert } from "@/ui/icons/lucide";

const DIALOG_WIDTH = 560;

export function ExamSummaryDialog({
  title,
  draft,
  onReveal,
  onSave,
  onClose,
}: {
  title: string;
  draft: ExamDraft;
  onReveal: (line: number) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("examBuilder");
  const flagged = draft.questions.filter((question) => question.issues.length);
  const stats = [
    { label: t("summary.parts"), value: draft.sections.length },
    { label: t("summary.questions"), value: draft.questions.length },
    { label: t("summary.points"), value: draft.totalPoints },
    { label: t("summary.issues"), value: draft.issues.length },
  ];
  return (
    <Dialog isOpen width={DIALOG_WIDTH} onOpenChange={(open) => !open && onClose()}>
      <DialogHeader title={t("summary.title")} subtitle={title} onOpenChange={() => onClose()} />
      <div className="flex flex-col gap-5 p-5">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-control bg-surface-sunken px-3 py-2.5">
              <dt className="text-xs text-fg-muted">{stat.label}</dt>
              <dd className="mt-0.5 text-xl font-semibold text-fg tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-fg">{t("summary.byType")}</span>
          <ul className="flex flex-col divide-y divide-border rounded-control border border-border">
            {Object.values(Q).map((type) => (
              <li key={type} className="flex items-center justify-between px-3 py-2 text-sm">
                <span className="text-fg">{t(`types.${type}`)}</span>
                <span className="text-fg-muted tabular-nums">
                  {draft.questions.filter((question) => question.type === type).length}
                </span>
              </li>
            ))}
          </ul>
        </div>
        {flagged.length ? (
          <div className="flex flex-col gap-2 rounded-control bg-warning-subtle p-3">
            <span className="flex items-start gap-2 text-sm text-fg">
              <Icon icon={TriangleAlert} size="sm" className="mt-0.5 shrink-0 text-warning" />
              {t("summary.issuesWarning", { count: flagged.length })}
            </span>
            <span className="flex flex-wrap gap-2 pl-6">
              {flagged.map((question) => (
                <Button
                  key={question.key}
                  size="sm"
                  variant="secondary"
                  label={t("question.number", { number: question.index + 1 })}
                  onClick={() => onReveal(question.startLine)}
                />
              ))}
            </span>
          </div>
        ) : (
          <span className="flex items-start gap-2 rounded-control bg-success-subtle p-3 text-sm text-fg">
            <Icon icon={CircleCheck} size="sm" className="mt-0.5 shrink-0 text-success" />
            {t("summary.readyNote")}
          </span>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" label={t("summary.back")} onClick={onClose} />
          <Button variant="primary" label={t("summary.save")} onClick={onSave} />
        </div>
      </div>
    </Dialog>
  );
}
