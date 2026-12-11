"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { InstructorRichTextField } from "../shared/InstructorRichTextField";
import { richTextFromPlain, richTextPlain } from "@/ui/editor/richText.document";
import { authoringAssets } from "@/entities/instructor/courses/authoringDocument.preview";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Button } from "@astryxdesign/core/Button";
import {
  INSTRUCTOR_ACTION_DELAY,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_MIN_LESSON_MINUTES,
  INSTRUCTOR_MAX_LESSON_MINUTES,
} from "@/entities/instructor/model/instructor.constants";
import { formatNumber } from "@/shared/lib/format";
import type { InstructorCourse, InstructorError } from "@/entities/instructor/model/instructor.types";
import { LESSON_KINDS } from "@/entities/learning/learning.constants";
import type { StudioLessonDraft } from "@/entities/learning/studio/studio.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";

const FIELD_ERROR = "error" as const;

export function InstructorLessonEditor({
  record,
  lesson,
  readOnly = false,
}: {
  record: InstructorCourse;
  lesson: StudioLessonDraft;
  readOnly?: boolean;
}) {
  const t = useTranslations("instructor");
  const locale = useLocale();
  const errorLabel = (code: InstructorError) =>
    code === INSTRUCTOR_ERRORS.DURATION
      ? t("errors.duration", {
          min: formatNumber(INSTRUCTOR_MIN_LESSON_MINUTES, locale),
          max: formatNumber(INSTRUCTOR_MAX_LESSON_MINUTES, locale),
        })
      : t(`errors.${code}`);
  const tKinds = useTranslations("learning.lessonKinds");
  const preview = useInstructorPreview();
  const assets = useMemo(
    () => authoringAssets(record, preview.model.revokedAuthoringAssets),
    [record, preview.model.revokedAuthoringAssets],
  );
  const canEdit = preview.canEdit && !readOnly;
  const draft = readOnly
    ? { value: { ...lesson, duration: String(lesson.durationMinutes) }, expectedRevision: 0 }
    : preview.draftFor(record, lesson);
  const input = draft.value;
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const [error, setError] = useState<InstructorError | null>(null);
  const [saved, setSaved] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const dirty =
    input.title !== lesson.title ||
    input.kind !== lesson.kind ||
    input.description !== lesson.description ||
    JSON.stringify(input.descriptionDocument ?? richTextFromPlain(input.description)) !==
      JSON.stringify(lesson.descriptionDocument ?? richTextFromPlain(lesson.description)) ||
    input.duration !== String(lesson.durationMinutes);
  const change = (values: Partial<typeof input>) => {
    preview.updateDraft(record, lesson, { ...input, ...values });
    setSaved(false);
  };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !canEdit || !dirty || (error === INSTRUCTOR_ERRORS.CONFLICT && !reviewed)) {
      return;
    }
    busy.current = true;
    setPending(true);
    setError(null);
    const generation = preview.generation;
    const command = {
      courseSlug: record.course.slug,
      draftId: record.versioning.draft?.id ?? "",
      lesson: input,
      expectedRevision: draft.expectedRevision,
    };
    await new Promise<void>((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.save(command, generation);
    if (result.ok) {
      setSaved(true);
    } else {
      setError(result.error);
      setReviewed(false);
    }
    busy.current = false;
    setPending(false);
  }
  return (
    <section className="min-w-0 rounded-card border border-border bg-surface p-5">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-fg-muted">{t("course.editor")}</p>
          <h2 className="mt-1 text-lg font-semibold break-words">
            {t("course.lessonLabel", { number: lesson.number, title: lesson.title })}
          </h2>
        </div>
        <p role="status" className="text-xs text-fg-muted">
          {t(dirty ? "course.unsaved" : "course.stored")}
        </p>
      </header>
      {!canEdit ? (
        <p className="mb-4 rounded-control bg-info-subtle p-3 text-sm text-fg-brand">
          {t("course.readOnly")}
        </p>
      ) : null}
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <TextInput
          label={t("course.lessonTitle")}
          value={input.title}
          onChange={(title) => change({ title })}
          isRequired
          isReadOnly={!canEdit}
          isDisabled={pending}
          status={
            error === INSTRUCTOR_ERRORS.REQUIRED && !input.title.trim()
              ? { type: FIELD_ERROR, message: t("errors.required") }
              : undefined
          }
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Selector
            label={t("course.kind")}
            value={input.kind}
            onChange={(value) => {
              const kind = Object.values(LESSON_KINDS).find((item) => item === value);
              if (kind) {
                change({ kind });
              }
            }}
            options={Object.values(LESSON_KINDS).map((value) => ({ value, label: tKinds(value) }))}
            isReadOnly={!canEdit}
            isDisabled={pending}
          />
          <TextInput
            label={t("course.duration")}
            value={input.duration}
            onChange={(duration) => change({ duration })}
            inputMode="numeric"
            isRequired
            isReadOnly={!canEdit}
            isDisabled={pending}
            status={
              error === INSTRUCTOR_ERRORS.DURATION
                ? { type: FIELD_ERROR, message: errorLabel(INSTRUCTOR_ERRORS.DURATION) }
                : undefined
            }
          />
        </div>
        <InstructorRichTextField
          id={`lesson-document-${record.course.slug}-${lesson.id}`}
          label={t("course.description")}
          value={input.descriptionDocument ?? richTextFromPlain(input.description)}
          assets={assets}
          onChange={(descriptionDocument) =>
            change({ descriptionDocument, description: richTextPlain(descriptionDocument) })
          }
          isReadOnly={!canEdit}
          isDisabled={pending}
        />
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {errorLabel(error)}
          </p>
        ) : null}
        {error === INSTRUCTOR_ERRORS.CONFLICT ? (
          <div className="rounded-control border border-border p-4">
            <h3 className="text-sm font-medium">{t("course.currentSaved")}</h3>
            <p className="mt-2 text-sm">{lesson.title}</p>
            <p className="mt-2 text-sm text-fg-muted">{lesson.description}</p>
            <div className="mt-3">
              <CheckboxInput
                label={t("course.reviewCurrent")}
                value={reviewed}
                isDisabled={pending}
                onChange={(value) => {
                  setReviewed(value);
                  if (value) {
                    preview.reviewDraft(record, lesson);
                  }
                }}
              />
            </div>
          </div>
        ) : null}
        {saved ? (
          <p role="status" className="rounded-control bg-success-subtle p-3 text-sm text-success">
            {t("course.saved")}
          </p>
        ) : null}
        {canEdit ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-fg-muted">{t("course.draftNote")}</p>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              label={t("course.save")}
              isLoading={pending}
              isDisabled={!dirty || (error === INSTRUCTOR_ERRORS.CONFLICT && !reviewed)}
            />
          </div>
        ) : null}
      </form>
      <details className="mt-5 border-t border-border pt-4">
        <summary className="cursor-pointer text-sm font-medium">{t("course.supportingContent")}</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="text-xs font-medium text-fg-muted">{t("course.objectives")}</h3>
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {lesson.objectives.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-medium text-fg-muted">{t("course.media")}</h3>
            <p className="mt-2 text-sm break-words">{lesson.mediaFileName || t("course.noMedia")}</p>
          </div>
        </div>
      </details>
    </section>
  );
}
