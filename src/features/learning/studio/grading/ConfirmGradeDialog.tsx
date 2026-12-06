"use client";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  canGradeSubmission,
  gradingContext,
  gradeTotal,
} from "@/entities/instructor/grading/grading.preview";
import { gradingDraftTotal } from "@/entities/instructor/grading/grading.validation";
import { GRADING_ACTIONS } from "@/entities/instructor/grading/grading.constants";
import { INSTRUCTOR_ERRORS, INSTRUCTOR_ACTION_DELAY } from "@/entities/instructor/model/instructor.constants";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { GradingHistory } from "./GradingHistory";
export function ConfirmGradeDialog({
  submissionId,
  onClose,
  onRecorded,
}: {
  submissionId: string;
  onClose: () => void;
  onRecorded: () => void;
}) {
  const t = useTranslations("instructor.grading");
  const tRoot = useTranslations("instructor");
  const preview = useInstructorPreview();
  const [confirmed, setConfirmed] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const [error, setError] = useState<InstructorError | null>(null);
  const submission = preview.model.gradingSubmissions.find(
    (item) =>
      item.id === submissionId && canGradeSubmission(preview.model, preview.persona, item, preview.userId),
  );
  const context = submission ? gradingContext(preview.model, submission) : null;
  const draft = submission ? preview.gradingDraftFor(submission) : null;
  const current = submission?.grades.at(-1);
  const total = context && draft ? gradingDraftTotal(context.rubric, draft) : null;
  const close = () => {
    if (!busy.current) onClose();
  };
  async function submit() {
    if (
      !submission ||
      !draft ||
      busy.current ||
      !confirmed ||
      (error === INSTRUCTOR_ERRORS.CONFLICT && !reviewed)
    )
      return;
    busy.current = true;
    setPending(true);
    const generation = preview.generation;
    await new Promise<void>((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.applyGrading(
      { kind: GRADING_ACTIONS.RECORD, submissionId: submission.id, draft, confirmed },
      generation,
    );
    busy.current = false;
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setReviewed(false);
      return;
    }
    onRecorded();
    onClose();
  }
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) close();
      }}
      purpose="form"
    >
      <DialogHeader
        title={t("confirmTitle")}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      />
      <div className="flex min-w-0 flex-col gap-4 p-5" aria-busy={pending}>
        {!submission || !context || !draft ? (
          <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />
        ) : (
          <>
            <p className="text-base font-semibold">{submission.studentName}</p>
            <p className="text-sm text-fg-muted">
              {context.assessment.title} · {context.title}
            </p>
            <dl className="grid gap-3 rounded-control bg-info-subtle p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-fg-muted">{t("currentScore")}</dt>
                <dd className="mt-1 text-lg font-semibold">
                  {current ? t("recordedScore", { score: gradeTotal(current) }) : t("ungraded")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-fg-muted">{t("newScore")}</dt>
                <dd className="mt-1 text-lg font-semibold">
                  {total === null
                    ? t("incompleteScores")
                    : t("score", { score: total, max: context.maximum })}
                </dd>
              </div>
            </dl>
            <ul className="list-inside list-disc">
              {draft.tasks?.map((task) => (
                <li key={task.id}>{task.text}</li>
              ))}
            </ul>
            <p className="text-xs leading-relaxed text-fg-muted">{t("confirmationImpact")}</p>
            <div className="rounded-control border border-border p-3">
              <h3 className="text-sm font-semibold">{t("reason")}</h3>
              <p className="mt-2 text-sm whitespace-pre-wrap">{draft.reason}</p>
              {draft.feedback ? (
                <>
                  <h3 className="mt-3 text-sm font-semibold">{t("feedback")}</h3>
                  <p className="mt-2 text-sm whitespace-pre-wrap">{draft.feedback}</p>
                </>
              ) : null}
            </div>
            {error ? (
              <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
                {tRoot(`errors.${error}`)}
              </p>
            ) : null}
            {error === INSTRUCTOR_ERRORS.CONFLICT ? (
              <>
                <GradingHistory submission={submission} showNotes />
                <CheckboxInput
                  size="sm"
                  label={t("reviewLatest")}
                  value={reviewed}
                  isDisabled={pending}
                  onChange={(value) => {
                    setReviewed(value);
                    if (value) preview.reviewGradingDraft(submission.id);
                  }}
                />
              </>
            ) : null}
            <CheckboxInput
              size="sm"
              label={t("confirm")}
              value={confirmed}
              onChange={setConfirmed}
              isDisabled={pending}
            />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" label={tRoot("cancel")} onClick={close} isDisabled={pending} />
              <Button
                variant="primary"
                label={t("confirmRecord")}
                onClick={submit}
                isLoading={pending}
                isDisabled={
                  !confirmed || total === null || (error === INSTRUCTOR_ERRORS.CONFLICT && !reviewed)
                }
              />
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
