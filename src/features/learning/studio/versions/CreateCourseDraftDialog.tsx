"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { VERSION_ACTIONS } from "@/entities/instructor/courses/courseVersion.constants";
import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import type { InstructorCourse, InstructorError } from "@/entities/instructor/model/instructor.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useRouter } from "@/i18n/navigation";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function CreateCourseDraftDialog({
  record,
  onClose,
}: {
  record: InstructorCourse;
  onClose: (value: boolean) => void;
}) {
  const t = useTranslations("instructor");
  const preview = useInstructorPreview();
  const router = useRouter();
  const [source, setSource] = useState(record.versioning.history.at(-1)?.id ?? "");
  const [summary, setSummary] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [revision, setRevision] = useState(record.revision);
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState<InstructorError | null>(null);
  return (
    <Dialog isOpen onOpenChange={onClose} purpose="form">
      <DialogHeader title={t("versions.create")} subtitle={record.course.title} onOpenChange={onClose} />
      <div className="flex flex-col gap-4 p-5">
        <p className="text-sm text-fg-muted">{t("versions.createNote")}</p>
        <Selector
          label={t("versions.source")}
          value={source}
          onChange={setSource}
          options={record.versioning.history.map((item) => ({
            value: item.id,
            label: t("versions.number", { number: item.number }),
          }))}
        />
        <TextArea label={t("versions.summary")} value={summary} onChange={setSummary} isRequired />
        <CheckboxInput
          size="sm"
          label={t("versions.confirmCreate")}
          value={confirmed}
          onChange={setConfirmed}
        />
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {t(`errors.${error}`)}
          </p>
        ) : null}
        {error === INSTRUCTOR_ERRORS.CONFLICT ? (
          <CheckboxInput
            size="sm"
            label={t("versions.reviewConflict")}
            value={reviewed}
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
            label={t("versions.create")}
            isDisabled={!confirmed || !summary.trim() || error === INSTRUCTOR_ERRORS.CONFLICT}
            onClick={() => {
              const result = preview.applyVersion(
                {
                  kind: VERSION_ACTIONS.CREATE,
                  courseSlug: record.course.slug,
                  expectedRevision: revision,
                  sourceVersionId: source,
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
              onClose(false);
              router.push(STUDIO_ROUTES.studioCourse(record.course.slug));
            }}
          />
        </div>
      </div>
    </Dialog>
  );
}
