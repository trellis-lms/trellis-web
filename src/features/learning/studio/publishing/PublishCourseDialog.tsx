"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { coursePreflight } from "@/entities/instructor/courses/courseVersion.preview";
import { VERSION_ACTIONS } from "@/entities/instructor/courses/courseVersion.constants";
import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import type { InstructorCourse, InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function PublishCourseDialog({
  record,
  onClose,
  onPublished,
}: {
  record: InstructorCourse;
  onClose: (value: boolean) => void;
  onPublished: (number: number) => void;
}) {
  const t = useTranslations("instructor");
  const preview = useInstructorPreview();
  const draft = record.versioning.draft;
  const [confirmed, setConfirmed] = useState(false);
  const [revision, setRevision] = useState(record.revision);
  const [error, setError] = useState<InstructorError | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const ready = coursePreflight(
    record,
    preview.hasUnsaved(record),
    preview.model.questionBank,
    preview.model.learningDocuments,
    preview.model.withdrawals,
  ).every((item) => item.passed);
  return (
    <Dialog isOpen onOpenChange={onClose} purpose="form">
      <DialogHeader
        title={t("preflight.confirmTitle")}
        subtitle={record.course.title}
        onOpenChange={onClose}
      />
      <div className="flex flex-col gap-4 p-5">
        <p className="text-sm text-fg-muted">{t("preflight.confirmNote", { number: draft?.number ?? 0 })}</p>
        <CheckboxInput
          size="sm"
          value={confirmed}
          onChange={setConfirmed}
          label={t("preflight.acknowledge")}
        />
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {t(`errors.${error}`)}
          </p>
        ) : null}
        {error === INSTRUCTOR_ERRORS.CONFLICT ? (
          <CheckboxInput
            size="sm"
            value={reviewed}
            label={t("versions.reviewConflict")}
            onChange={(value) => {
              if (value) {
                setReviewed(true);
                setRevision(record.revision);
                setError(null);
              }
            }}
          />
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} onClick={() => onClose(false)} />
          <Button
            variant="primary"
            label={t("preflight.publish")}
            isDisabled={!draft || !ready || !confirmed || error === INSTRUCTOR_ERRORS.CONFLICT}
            onClick={() => {
              if (!draft) return;
              const result = preview.applyVersion(
                {
                  kind: VERSION_ACTIONS.PUBLISH,
                  courseSlug: record.course.slug,
                  draftId: draft.id,
                  expectedRevision: revision,
                  confirmed,
                  hasUnsaved: preview.hasUnsaved(record),
                },
                preview.generation,
              );
              if (!result.ok) {
                setError(result.error);
                setReviewed(false);
                return;
              }
              onPublished(draft.number);
              onClose(false);
            }}
          />
        </div>
      </div>
    </Dialog>
  );
}
