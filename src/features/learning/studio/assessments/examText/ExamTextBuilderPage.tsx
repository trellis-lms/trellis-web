"use client";

import { useId, useState } from "react";
import { useLocale } from "next-intl";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import { examKeywordLocale } from "@/entities/learning/examText/examText.constants";
import { ownBankEntries } from "@/entities/learning/examText/examText.ownBank";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { ExamSummaryDialog, type SavedExam } from "./ExamSummaryDialog";
import { ExamTextBuilder, type ExamBuilderSource } from "./ExamTextBuilder";

/** The builder over the sample store, which keeps the class screens working in mock mode. */
export function ExamTextBuilderPage({
  revising,
  bankId,
  ...source
}: ExamBuilderSource & {
  /** The saved exam this text revises: saving then makes its next version instead of a new exam. */
  revising?: SavedExam;
}) {
  const locale = useLocale();
  const preview = useInstructorPreview();
  const draftId = useId();
  const [saved, setSaved] = useState<SavedExam | null>(revising ?? null);
  return (
    <ExamTextBuilder
      {...source}
      revising={Boolean(revising)}
      bankId={bankId ?? preview.selectedBanks[CONTENT_AREAS.TEACHING]}
      bankQuestions={ownBankEntries(
        preview.model,
        preview.contentActor(CONTENT_AREAS.TEACHING),
        examKeywordLocale(locale),
      )}
      renderSummary={({ onSaved, ...summary }) => (
        <ExamSummaryDialog
          {...summary}
          draftId={draftId}
          saved={saved}
          onSaved={(next, message) => {
            setSaved(next);
            onSaved(message);
          }}
        />
      )}
    />
  );
}
