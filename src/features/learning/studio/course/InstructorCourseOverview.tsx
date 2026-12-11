"use client";
import { useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { RichTextRenderer } from "@/ui/editor/RichTextRenderer";
import { richTextFromPlain } from "@/ui/editor/richText.document";
import { authoringAssets } from "@/entities/instructor/courses/authoringDocument.preview";
import type { InstructorCourse, InstructorError } from "@/entities/instructor/model/instructor.types";
import { INSTRUCTOR_ACTION_DELAY, INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { InstructorRichTextField } from "../shared/InstructorRichTextField";
import type { RichDocument } from "@/ui/editor/richText.types";
export function InstructorCourseOverview({
  record,
  document,
  readOnly,
}: {
  record: InstructorCourse;
  document?: RichDocument;
  readOnly: boolean;
}) {
  const tRich = useTranslations("richText");
  const t = useTranslations("instructor"),
    preview = useInstructorPreview();
  const draft = preview.courseDocumentDraft(record);
  const value = readOnly ? (document ?? richTextFromPlain(record.course.title)) : draft.value;
  const setValue = (value: RichDocument) => preview.updateCourseDocument(record, value);
  const revision = draft.expectedRevision;
  const [pending, setPending] = useState(false),
    [error, setError] = useState<InstructorError | null>(null),
    [saved, setSaved] = useState(false);
  const busy = useRef(false),
    assets = useMemo(
      () => authoringAssets(record, preview.model.revokedAuthoringAssets),
      [record, preview.model.revokedAuthoringAssets],
    );
  const dirty = JSON.stringify(value) !== JSON.stringify(document ?? richTextFromPlain(record.course.title));
  async function save() {
    if (busy.current || readOnly) return;
    busy.current = true;
    setPending(true);
    setError(null);
    const generation = preview.generation;
    await new Promise((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.applyCourseDocument(
      {
        courseSlug: record.course.slug,
        draftId: record.versioning.draft?.id ?? "",
        expectedRevision: revision,
        document: value,
      },
      generation,
    );
    busy.current = false;
    setPending(false);
    if (result.ok) {
      setSaved(true);
    } else setError(result.error);
  }
  return (
    <section className="min-w-0 rounded-card border border-border bg-surface p-4">
      <h2 className="mb-4 text-lg font-semibold">{t("documents.courseOverview")}</h2>
      <InstructorRichTextField
        id={`course-document-${record.course.slug}`}
        label={t("documents.courseOverview")}
        value={value}
        onChange={(next) => {
          setValue(next);
          setSaved(false);
        }}
        assets={assets}
        isReadOnly={readOnly}
        isDisabled={pending}
      />
      {!readOnly ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="sm"
            label={t("documents.saveCourse")}
            isDisabled={!dirty}
            isLoading={pending}
            onClick={() => {
              void save();
            }}
          />
          <Button
            variant="ghost"
            size="sm"
            label={t("cancel")}
            isDisabled={pending}
            onClick={() => {
              setValue(document ?? richTextFromPlain(record.course.title));
              preview.reviewCourseDocument(record);
              setError(null);
              setSaved(false);
            }}
          />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {t(`errors.${error}`)}
        </p>
      ) : null}
      {error === INSTRUCTOR_ERRORS.CONFLICT ? (
        <section className="mt-3 rounded-control border border-border p-3">
          <h3 className="mb-2 text-sm font-medium">{t("documents.currentOverview")}</h3>
          <RichTextRenderer
            value={document ?? richTextFromPlain(record.course.title)}
            assets={assets}
            unavailableLabel={tRich("unavailableAsset")}
            tableLabel={tRich("table")}
          />
          <Button
            className="mt-3"
            variant="secondary"
            size="sm"
            label={t("documents.reviewCurrent")}
            onClick={() => {
              preview.reviewCourseDocument(record);
              setError(null);
            }}
          />
        </section>
      ) : null}
      {saved ? (
        <p role="status" className="mt-3 text-sm text-success">
          {t("course.saved")}
        </p>
      ) : null}
    </section>
  );
}
