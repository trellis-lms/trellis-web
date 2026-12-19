"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { QUESTION_ACTIONS } from "@/entities/instructor/questions/questionAuthoring.constants";
import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import {
  canReadQuestion,
  resolveQuestionRevision,
} from "@/entities/instructor/questions/questionAuthoring.selectors";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { QuestionPayloadView } from "@/features/learning/shared/content/QuestionPayloadView";
export type QuestionDialogTarget = {
  kind: typeof QUESTION_ACTIONS.REVISE;
  questionId: string;
  revisionId: string;
};
/** Writes a new revision of a question whose current wording is already used, so the old one stays intact. */
export function QuestionActionDialog({
  target,
  onClose,
}: {
  target: QuestionDialogTarget;
  onClose: () => void;
}) {
  const t = useTranslations("instructor.questions");
  const tRoot = useTranslations("instructor");
  const preview = useInstructorPreview();
  const entry = resolveQuestionRevision(preview.model, target.revisionId);
  const question =
    entry && canReadQuestion(preview.model, preview.persona, entry.question, preview.userId)
      ? entry.question
      : undefined;
  const currentRevision = question?.revision;
  const [expected, setExpected] = useState(currentRevision ?? 0);
  const [summary, setSummary] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState<InstructorError | null>(null);
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      purpose="form"
    >
      <DialogHeader
        title={t("newRevision")}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      />
      <div className="flex flex-col gap-4 p-5">
        {!question || !entry ? (
          <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />
        ) : (
          <>
            <p className="text-sm font-medium break-words">{entry.revision.payload.prompt}</p>
            <p className="text-sm text-fg-muted">{t("reviseNote", { number: entry.revision.number })}</p>
            <TextArea label={t("changeSummary")} value={summary} onChange={setSummary} rows={3} isRequired />
            <CheckboxInput size="sm" label={t("confirmRevise")} value={confirmed} onChange={setConfirmed} />
            {error ? (
              <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
                {tRoot(`errors.${error}`)}
              </p>
            ) : null}
            {error === INSTRUCTOR_ERRORS.CONFLICT ? (
              <div className="rounded-control border border-border p-3">
                <p className="mb-3 text-sm font-semibold">{t("currentSaved")}</p>
                <QuestionPayloadView payload={entry.revision.payload} showAnswers />
                <CheckboxInput
                  className="mt-3"
                  size="sm"
                  value={reviewed}
                  label={t("reviewCurrent")}
                  onChange={(value) => {
                    setReviewed(value);
                    if (value) {
                      setExpected(currentRevision ?? 0);
                      setError(null);
                    }
                  }}
                />
              </div>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" label={tRoot("cancel")} onClick={onClose} />
              <Button
                variant="primary"
                label={t("newRevision")}
                isDisabled={!confirmed || !summary.trim() || error === INSTRUCTOR_ERRORS.CONFLICT}
                onClick={() => {
                  const result = preview.applyQuestion(
                    {
                      kind: QUESTION_ACTIONS.REVISE,
                      questionId: question.id,
                      sourceRevisionId: entry.revision.id,
                      expectedRevision: expected,
                      summary,
                      confirmed,
                    },
                    preview.generation,
                  );
                  if (!result.ok) {
                    setError(result.error);
                    setReviewed(false);
                    return;
                  }
                  onClose();
                }}
              />
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
