"use client";
import { GradingTasksEditor } from "./GradingTasksEditor";
import dynamic from "next/dynamic";
import { scoreUnits } from "@/entities/learning/assessment/scoring";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import { gradingContext } from "@/entities/instructor/grading/grading.preview";
import { validateGradingScores, gradingDraftTotal } from "@/entities/instructor/grading/grading.validation";
import { GRADING_ERRORS, GRADING_MIN_SCORE } from "@/entities/instructor/grading/grading.constants";
import type { GradingSubmission, GradingDraft } from "@/entities/instructor/grading/grading.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const ConfirmDialog = dynamic(() =>
  import("./ConfirmGradeDialog").then((module) => module.ConfirmGradeDialog),
);
const FIELD_ERROR = "error" as const;
export function SubmissionGradingEditor({ submission }: { submission: GradingSubmission }) {
  const t = useTranslations("instructor.grading");
  const tRoot = useTranslations("instructor");
  const preview = useInstructorPreview();
  const [error, setError] = useState<InstructorError | null>(null);
  const [open, setOpen] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const context = gradingContext(preview.model, submission);
  const draft = preview.gradingDraftFor(submission);
  if (!context) return null;
  const total = gradingDraftTotal(context.rubric, draft);
  const change = (value: Partial<GradingDraft>) => {
    preview.updateGradingDraft(submission.id, { ...draft, ...value });
    setRecorded(false);
  };
  const review = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = validateGradingScores(context.rubric, draft);
    if (invalid) {
      setError(invalid);
      return;
    }
    if (!draft.reason.trim()) {
      setError(GRADING_ERRORS.REASON);
      return;
    }
    setError(null);
    setOpen(true);
  };
  return (
    <section className="min-w-0 rounded-card border border-border bg-surface p-5">
      <header>
        <h2 className="text-lg font-semibold">
          {t(submission.grades.length ? "adjustTitle" : "gradeTitle")}
        </h2>
        <p className="mt-2 text-sm text-fg-muted">{t("rubricProposal")}</p>
      </header>
      <form onSubmit={review} noValidate className="mt-5 flex flex-col gap-4">
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          {context.rubric.criteria.map((criterion) => {
            const value = draft.scores[criterion.id] ?? "";
            const invalid =
              !value.trim() ||
              scoreUnits(Number(value)) === null ||
              Number(value) < GRADING_MIN_SCORE ||
              Number(value) > criterion.max;
            return (
              <div key={criterion.id} className="min-w-0 rounded-control border border-border p-4">
                <TextInput
                  label={criterion.label}
                  value={value}
                  onChange={(score) => change({ scores: { ...draft.scores, [criterion.id]: score } })}
                  inputMode="decimal"
                  isRequired
                  description={t("scoreRange", { min: GRADING_MIN_SCORE, max: criterion.max })}
                  status={
                    error === GRADING_ERRORS.SCORES && invalid
                      ? {
                          type: FIELD_ERROR,
                          message: t("scoreRange", { min: GRADING_MIN_SCORE, max: criterion.max }),
                        }
                      : undefined
                  }
                />
                <p className="mt-3 text-xs text-fg-muted">{criterion.description}</p>
              </div>
            );
          })}
        </div>
        <p role="status" className="rounded-control bg-info-subtle p-3 text-sm font-semibold">
          {total === null
            ? t("incompleteScores")
            : t("proposedTotal", { score: total, max: context.maximum })}
        </p>
        <TextArea
          label={t("feedback")}
          description={t("feedbackNote")}
          value={draft.feedback}
          onChange={(feedback) => change({ feedback })}
          rows={4}
        />
        <GradingTasksEditor draft={draft} rubric={context.rubric} submission={submission} onChange={change} />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            variant="secondary"
            label={t("saveFeedback")}
            onClick={() => preview.saveGradingFeedback(submission.id)}
          />
          {preview.savedGradingFeedback[submission.id] === draft.feedback ? (
            <p role="status" className="text-xs text-success">
              {t("feedbackSaved")}
            </p>
          ) : null}
        </div>
        <TextArea
          label={t("reason")}
          value={draft.reason}
          onChange={(reason) => change({ reason })}
          rows={2}
          isRequired
          status={
            error === GRADING_ERRORS.REASON
              ? { type: FIELD_ERROR, message: tRoot("errors.gradingReason") }
              : undefined
          }
        />
        {error ? (
          <p role="alert" tabIndex={-1} className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
            {tRoot(`errors.${error}`)}
          </p>
        ) : null}
        {recorded ? (
          <p role="status" className="rounded-control bg-success-subtle p-3 text-sm text-success">
            {t("recorded")}
          </p>
        ) : null}
        <Button
          type="submit"
          variant="primary"
          size="sm"
          label={t(submission.grades.length ? "reviewAdjustment" : "reviewGrade")}
        />
      </form>
      {open ? (
        <ConfirmDialog
          submissionId={submission.id}
          onClose={() => setOpen(false)}
          onRecorded={() => setRecorded(true)}
        />
      ) : null}
    </section>
  );
}
