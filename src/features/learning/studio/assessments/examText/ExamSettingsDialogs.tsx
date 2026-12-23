"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { POINT_SPLITS, type PointSplit } from "@/entities/learning/examText/examText.edits";
import { roundPoints } from "@/entities/learning/examText/examText.parser";
import { EXAM_PRESENTATION } from "@/features/learning/shared/examText/examBuilder.constants";
import type { ExamDraft, ExamInfo } from "@/entities/learning/examText/examText.types";

const SPLITS: readonly PointSplit[] = POINT_SPLITS;
const DIALOG_WIDTH = 480;

export function ExamPointsDialog({
  draft,
  onApply,
  onClose,
}: {
  draft: ExamDraft;
  onApply: (total: number, split: PointSplit) => void;
  onClose: () => void;
}) {
  const t = useTranslations("examBuilder");
  const [total, setTotal] = useState(draft.totalPoints || draft.questions.length);
  const [split, setSplit] = useState<PointSplit>(POINT_SPLITS[0]);
  const parts = draft.sections.filter((section) => section.questions.length).length || 1;
  const each = roundPoints(total / (split === POINT_SPLITS[0] ? draft.questions.length || 1 : parts));
  return (
    <Dialog isOpen purpose="form" width={DIALOG_WIDTH} onOpenChange={(open) => !open && onClose()}>
      <DialogHeader title={t("pointsDialog.title")} onOpenChange={() => onClose()} />
      <div className="flex flex-col gap-5 p-5">
        <p className="text-sm text-fg-muted">{t("pointsDialog.description")}</p>
        <NumberInput
          label={t("pointsDialog.total")}
          value={total}
          onChange={(value) => setTotal(Math.max(0, value))}
        />
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-fg">{t("pointsDialog.split")}</span>
          <SegmentedControl
            label={t("pointsDialog.split")}
            layout={EXAM_PRESENTATION.FILL}
            value={split}
            onChange={(value) => setSplit(SPLITS.find((candidate) => candidate === value) ?? POINT_SPLITS[0])}
          >
            {SPLITS.map((value) => (
              <SegmentedControlItem key={value} value={value} label={t(`pointsDialog.${value}`)} />
            ))}
          </SegmentedControl>
          <span className="text-sm text-fg-muted">
            {t(split === POINT_SPLITS[0] ? "pointsDialog.preview" : "pointsDialog.previewSection", {
              points: each,
            })}
          </span>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} onClick={onClose} />
          <Button
            variant="primary"
            label={t("pointsDialog.apply")}
            isDisabled={!draft.questions.length || total <= 0}
            onClick={() => onApply(total, split)}
          />
        </div>
      </div>
    </Dialog>
  );
}

export function ExamInfoDialog({
  info,
  hasRunSettings,
  onSave,
  onClose,
}: {
  info: ExamInfo;
  /** Time and attempts; a saved exam on the server holds neither, they belong to assigning it. */
  hasRunSettings: boolean;
  onSave: (info: ExamInfo) => void;
  onClose: () => void;
}) {
  const t = useTranslations("examBuilder");
  const [value, setValue] = useState(info);
  return (
    <Dialog isOpen purpose="form" width={DIALOG_WIDTH} onOpenChange={(open) => !open && onClose()}>
      <DialogHeader title={t("infoDialog.title")} onOpenChange={() => onClose()} />
      <div className="flex flex-col gap-4 p-5">
        <TextInput
          label={t("infoDialog.subject")}
          value={value.subject}
          onChange={(subject) => setValue({ ...value, subject })}
        />
        {hasRunSettings ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberInput
              label={t("infoDialog.duration")}
              value={value.durationMinutes}
              onChange={(durationMinutes) =>
                setValue({ ...value, durationMinutes: Math.max(1, durationMinutes) })
              }
            />
            <NumberInput
              label={t("infoDialog.attempts")}
              value={value.attempts}
              onChange={(attempts) => setValue({ ...value, attempts: Math.max(1, attempts) })}
            />
          </div>
        ) : (
          <p className="text-sm text-fg-muted">{t("infoDialog.runLater")}</p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} onClick={onClose} />
          <Button variant="primary" label={t("infoDialog.save")} onClick={() => onSave(value)} />
        </div>
      </div>
    </Dialog>
  );
}
