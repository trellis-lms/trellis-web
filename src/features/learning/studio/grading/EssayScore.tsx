"use client";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { gradingContext, gradeTotal } from "@/entities/instructor/grading/grading.preview";
import { validateGradingScores } from "@/entities/instructor/grading/grading.validation";
import { GRADING_ACTIONS, GRADING_MIN_SCORE } from "@/entities/instructor/grading/grading.constants";
import type { GradingSubmission, GradingDraft } from "@/entities/instructor/grading/grading.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { GradingHistory } from "./GradingHistory";

const FIELD_ERROR = "error" as const;

/**
 * The score of one written answer, inside the paper. Graded: the score and the comment, with
 * "Sửa điểm". Not graded yet: a score per criterion and an optional comment. Changing a recorded
 * score asks for a short reason, which the grade history keeps.
 */
export function EssayScore({ submission, canGrade }: { submission: GradingSubmission; canGrade: boolean }) {
  const t = useTranslations("instructor.grading");
  const tRoot = useTranslations("instructor");
  const preview = useInstructorPreview();
  const latest = submission.grades.at(-1);
  const [editing, setEditing] = useState(!latest);
  const [error, setError] = useState<InstructorError | null>(null);
  const context = gradingContext(preview.model, submission);
  if (!context) return null;
  const rubric = context.rubric;
  const draft = preview.gradingDraftFor(submission);
  const adjusting = Boolean(latest);
  const change = (value: Partial<GradingDraft>) =>
    preview.updateGradingDraft(submission.id, { ...draft, ...value });

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = validateGradingScores(rubric, draft);
    if (invalid) return setError(invalid);
    const result = preview.applyGrading(
      { kind: GRADING_ACTIONS.RECORD, submissionId: submission.id, draft, confirmed: true },
      preview.generation,
    );
    if (!result.ok) return setError(result.error);
    setError(null);
    setEditing(false);
  }

  if (!editing && latest)
    return (
      <div className="mt-4 flex min-w-0 flex-col gap-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-base font-semibold">
            {t("totalScore", { score: gradeTotal(latest), max: context.maximum })}
          </p>
          {canGrade ? (
            <Button size="sm" variant="ghost" label={t("editScore")} onClick={() => setEditing(true)} />
          ) : null}
        </div>
        {latest.feedback ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-fg-muted">{latest.feedback}</p>
        ) : null}
        {submission.grades.length > 1 ? (
          <details>
            <summary className="cursor-pointer text-xs text-fg-muted">
              {t("changedTimes", { count: submission.grades.length - 1 })}
            </summary>
            <div className="mt-3">
              <GradingHistory submission={submission} showNotes={canGrade} />
            </div>
          </details>
        ) : null}
      </div>
    );

  if (!canGrade)
    return <p className="mt-4 border-t border-border pt-4 text-sm text-fg-muted">{t("needsGrading")}</p>;

  return (
    <form onSubmit={save} noValidate className="mt-4 flex min-w-0 flex-col gap-3 border-t border-border pt-4">
      <div className="flex min-w-0 flex-wrap gap-3">
        {context.rubric.criteria.map((criterion) => (
          <div key={criterion.id} className="w-full max-w-48 min-w-0">
            <TextInput
              label={
                context.rubric.criteria.length > 1 && criterion.label
                  ? `${t("score")} · ${criterion.label}`
                  : t("score")
              }
              value={draft.scores[criterion.id] ?? ""}
              onChange={(score) => change({ scores: { ...draft.scores, [criterion.id]: score } })}
              inputMode="decimal"
              size="sm"
              description={t("scoreOutOf", { min: GRADING_MIN_SCORE, max: criterion.max })}
              status={
                error && !adjusting ? { type: FIELD_ERROR, message: tRoot(`errors.${error}`) } : undefined
              }
            />
          </div>
        ))}
      </div>
      <TextArea
        label={t("comment")}
        value={draft.feedback}
        onChange={(feedback) => change({ feedback })}
        rows={2}
        size="sm"
      />
      {adjusting ? (
        <TextInput
          label={t("changeReason")}
          value={draft.reason}
          onChange={(reason) => change({ reason })}
          size="sm"
          isRequired
        />
      ) : null}
      {error && adjusting ? (
        <p role="alert" className="text-sm text-danger">
          {tRoot(`errors.${error}`)}
        </p>
      ) : null}
      <span className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" variant="primary" label={t("saveScore")} />
        {adjusting ? (
          <Button
            size="sm"
            variant="ghost"
            label={tRoot("cancel")}
            onClick={() => {
              setError(null);
              setEditing(false);
            }}
          />
        ) : null}
      </span>
    </form>
  );
}
