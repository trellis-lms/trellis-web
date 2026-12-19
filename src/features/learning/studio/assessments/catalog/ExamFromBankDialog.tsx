"use client";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import { StandaloneAssessmentBuilder } from "../StandaloneAssessmentBuilder";

const DIALOG_WIDTH = 720;
const DIALOG_MAX_HEIGHT = "90dvh";

/** The bank route into an exam, kept in a dialog so the catalog stays a list of exams. */
export function ExamFromBankDialog({
  editing,
  onClose,
}: {
  editing?: StandaloneAssessment;
  onClose: () => void;
}) {
  const t = useTranslations("instructor.exams");
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      purpose="form"
      width={DIALOG_WIDTH}
      maxHeight={DIALOG_MAX_HEIGHT}
      padding={5}
    >
      <DialogHeader
        title={t(editing ? "newVersionTitle" : "fromBankTitle")}
        subtitle={t(editing ? "newVersionNote" : "fromBankNote")}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      />
      <StandaloneAssessmentBuilder editing={editing} onDone={onClose} />
    </Dialog>
  );
}
