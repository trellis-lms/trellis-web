"use client";
import { useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { InstructorRichTextField } from "../shared/InstructorRichTextField";
import { richTextFromPlain } from "@/ui/editor/richText.document";
import { authoringAssets } from "@/entities/instructor/courses/authoringDocument.preview";
import { Button } from "@astryxdesign/core/Button";
import {
  ASSESSMENT_SETTINGS_DEFAULT,
  ASSESSMENT_FEEDBACK,
} from "@/entities/instructor/assessmentReview/assessmentReview.constants";
import { INSTRUCTOR_ACTION_DELAY } from "@/entities/instructor/model/instructor.constants";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSettings } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function AssessmentSettingsDialog({
  courseSlug,
  assessmentId,
  onClose,
}: {
  courseSlug: string;
  assessmentId: string | null;
  onClose: () => void;
}) {
  const t = useTranslations("instructor.assessments"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const course = preview.model.courses.find((item) => item.course.slug === courseSlug);
  const assessment = course?.versioning.assessments.find((item) => item.id === assessmentId);
  const assets = useMemo(
    () => (course ? authoringAssets(course, preview.model.revokedAuthoringAssets) : []),
    [course, preview.model.revokedAuthoringAssets],
  );
  const [instructions, setInstructions] = useState(
    assessment?.settings?.instructions ?? richTextFromPlain(""),
  );
  const [title, setTitle] = useState(assessment?.title ?? ""),
    [lessonId, setLesson] = useState(assessment?.lessonId ?? course?.lessons[0]?.id ?? ""),
    [duration, setDuration] = useState(
      String(assessment?.settings?.durationMinutes ?? ASSESSMENT_SETTINGS_DEFAULT.durationMinutes),
    ),
    [attempts, setAttempts] = useState(
      String(assessment?.settings?.maxAttempts ?? ASSESSMENT_SETTINGS_DEFAULT.maxAttempts),
    ),
    [feedback, setFeedback] = useState<AssessmentSettings["feedback"]>(
      assessment?.settings?.feedback ?? ASSESSMENT_SETTINGS_DEFAULT.feedback,
    ),
    [confirmed, setConfirmed] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState<InstructorError | null>(null);
  const busy = useRef(false);
  const [expectedRevision] = useState(course?.revision ?? 0);
  async function save() {
    if (busy.current || !confirmed) return;
    busy.current = true;
    setPending(true);
    const generation = preview.generation;
    await new Promise<void>((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.applyAssessment(
      {
        courseSlug,
        assessmentId,
        title,
        lessonId,
        expectedRevision,
        settings: {
          durationMinutes: Number(duration),
          maxAttempts: Number(attempts),
          feedback,
          instructions,
        },
        confirmed,
      },
      generation,
    );
    busy.current = false;
    setPending(false);
    if (result.ok) onClose();
    else setError(result.error);
  }
  return (
    <Dialog
      isOpen
      purpose="form"
      onOpenChange={(open) => {
        if (!open && !busy.current) onClose();
      }}
    >
      <DialogHeader
        title={t(assessment ? "settings" : "create")}
        onOpenChange={(open) => {
          if (!open && !busy.current) onClose();
        }}
      />
      <div className="flex min-w-0 flex-col gap-4 p-5">
        <p className="text-sm text-fg-muted">{t("policy")}</p>
        <TextInput label={t("name")} value={title} onChange={setTitle} isRequired />
        <Selector
          label={t("lesson")}
          value={lessonId}
          onChange={setLesson}
          options={(course?.lessons ?? []).map((item) => ({ value: item.id, label: item.title }))}
        />
        <TextInput label={t("duration")} value={duration} onChange={setDuration} inputMode="numeric" />
        <TextInput label={t("attempts")} value={attempts} onChange={setAttempts} inputMode="numeric" />
        <InstructorRichTextField
          id={`assessment-instructions-${assessmentId ?? courseSlug}`}
          label={tRoot("documents.instructions")}
          value={instructions}
          onChange={setInstructions}
          assets={assets}
          isDisabled={pending}
        />
        <Selector
          label={t("feedback")}
          value={feedback}
          onChange={(value) => {
            const next = Object.values(ASSESSMENT_FEEDBACK).find((item) => item === value);
            if (next) setFeedback(next);
          }}
          options={Object.values(ASSESSMENT_FEEDBACK).map((value) => ({
            value,
            label: t(`feedbackOptions.${value}`),
          }))}
        />
        {error ? (
          <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
            {tRoot(`errors.${error}`)}
          </p>
        ) : null}
        <CheckboxInput size="sm" label={t("confirmSettings")} value={confirmed} onChange={setConfirmed} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" label={tRoot("cancel")} onClick={onClose} isDisabled={pending} />
          <Button
            variant="primary"
            label={t("save")}
            onClick={save}
            isLoading={pending}
            isDisabled={!confirmed}
          />
        </div>
      </div>
    </Dialog>
  );
}
