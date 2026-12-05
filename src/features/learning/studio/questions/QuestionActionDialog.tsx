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
export type QuestionDialogTarget =
  | { kind: typeof QUESTION_ACTIONS.REVISE; questionId: string; revisionId: string }
  | {
      kind: typeof QUESTION_ACTIONS.PIN;
      courseSlug: string;
      assessmentId: string;
      fromRevisionId: string;
      toRevisionId: string;
      draftId: string;
    }
  | {
      kind: typeof QUESTION_ACTIONS.ADD | typeof QUESTION_ACTIONS.REMOVE;
      courseSlug: string;
      assessmentId: string;
      revisionId: string;
      draftId: string;
    };
const ACTION_LABELS = {
  [QUESTION_ACTIONS.REVISE]: "newRevision",
  [QUESTION_ACTIONS.PIN]: "replaceTitle",
  [QUESTION_ACTIONS.ADD]: "addTitle",
  [QUESTION_ACTIONS.REMOVE]: "removeTitle",
} as const;
const CONFIRM_LABELS = {
  [QUESTION_ACTIONS.REVISE]: "newRevision",
  [QUESTION_ACTIONS.PIN]: "replaceConfirm",
  [QUESTION_ACTIONS.ADD]: "addConfirm",
  [QUESTION_ACTIONS.REMOVE]: "removeConfirm",
} as const;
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
  const course =
    target.kind !== QUESTION_ACTIONS.REVISE
      ? preview.model.courses.find((item) => item.course.slug === target.courseSlug && preview.canRead(item))
      : undefined;
  const entry = resolveQuestionRevision(
    preview.model,
    target.kind === QUESTION_ACTIONS.PIN ? target.toRevisionId : target.revisionId,
  );
  const question =
    entry && canReadQuestion(preview.model, preview.persona, entry.question, preview.userId)
      ? entry.question
      : undefined;
  const currentRevision = target.kind === QUESTION_ACTIONS.REVISE ? question?.revision : course?.revision;
  const [expected, setExpected] = useState(currentRevision ?? 0);
  const [summary, setSummary] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState<InstructorError | null>(null);
  const previous =
    target.kind === QUESTION_ACTIONS.PIN
      ? resolveQuestionRevision(preview.model, target.fromRevisionId)
      : undefined;
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      purpose="form"
    >
      <DialogHeader
        title={t(ACTION_LABELS[target.kind])}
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
            <p className="text-sm text-fg-muted">
              {target.kind === QUESTION_ACTIONS.REVISE
                ? t("reviseNote", { number: entry.revision.number })
                : target.kind === QUESTION_ACTIONS.PIN
                  ? t("replaceNote", {
                      from: previous?.revision.number ?? 0,
                      to: entry.revision.number,
                      course: course?.course.title ?? "",
                    })
                  : t(target.kind === QUESTION_ACTIONS.ADD ? "addNote" : "removeNote", {
                      number: entry.revision.number,
                      course: course?.course.title ?? "",
                    })}
            </p>
            {previous ? (
              <p className="rounded-control bg-info-subtle p-3 text-sm">
                {t("replacementPoints", {
                  from: previous.revision.payload.points,
                  to: entry.revision.payload.points,
                })}
              </p>
            ) : null}
            {target.kind !== QUESTION_ACTIONS.REVISE ? (
              <details className="rounded-control border border-border p-3">
                <summary className="cursor-pointer text-sm font-medium">{t("reviewSavedContent")}</summary>
                {previous ? (
                  <div className="mt-3 border-b border-border pb-3">
                    <h3 className="mb-3 text-sm font-semibold">
                      {t("revisionNumber", { number: previous.revision.number })}
                    </h3>
                    <QuestionPayloadView payload={previous.revision.payload} showAnswers />
                  </div>
                ) : null}
                <div className="mt-3">
                  <h3 className="mb-3 text-sm font-semibold">
                    {t("revisionNumber", { number: entry.revision.number })}
                  </h3>
                  <QuestionPayloadView payload={entry.revision.payload} showAnswers />
                </div>
              </details>
            ) : null}
            {target.kind === QUESTION_ACTIONS.REVISE ? (
              <TextArea
                label={t("changeSummary")}
                value={summary}
                onChange={setSummary}
                rows={3}
                isRequired
              />
            ) : null}
            <CheckboxInput
              size="sm"
              label={t(target.kind === QUESTION_ACTIONS.REVISE ? "confirmRevise" : "confirmReplace")}
              value={confirmed}
              onChange={setConfirmed}
            />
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
                variant={target.kind === QUESTION_ACTIONS.REMOVE ? "destructive" : "primary"}
                label={t(CONFIRM_LABELS[target.kind])}
                isDisabled={
                  !confirmed ||
                  (target.kind === QUESTION_ACTIONS.REVISE && !summary.trim()) ||
                  error === INSTRUCTOR_ERRORS.CONFLICT
                }
                onClick={() => {
                  const command =
                    target.kind === QUESTION_ACTIONS.REVISE
                      ? {
                          kind: QUESTION_ACTIONS.REVISE,
                          questionId: question.id,
                          sourceRevisionId: entry.revision.id,
                          expectedRevision: expected,
                          summary,
                          confirmed,
                        }
                      : { ...target, expectedRevision: expected, confirmed };
                  const result = preview.applyQuestion(command, preview.generation);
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
