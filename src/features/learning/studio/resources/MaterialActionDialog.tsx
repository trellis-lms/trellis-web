"use client";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { MATERIAL_ACTIONS as A } from "@/entities/instructor/materials/material.constants";
import { MATERIAL_SAMPLES } from "@/entities/instructor/materials/material.fixtures";
import { INSTRUCTOR_ACTION_DELAY, INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import type { MaterialCommand } from "@/entities/instructor/materials/material.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function MaterialActionDialog({
  command,
  onClose,
}: {
  command: MaterialCommand;
  onClose: () => void;
}) {
  const t = useTranslations("instructor.materials"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const [value, setValue] = useState(command),
    [pending, setPending] = useState(false),
    [error, setError] = useState<InstructorError | null>(null);
  const busy = useRef(false);
  const course = preview.model.courses.find((item) => item.course.slug === value.courseSlug);
  const sampleAction = value.kind === A.UPLOAD || value.kind === A.RESUBMIT;
  async function save() {
    if (busy.current || !value.confirmed) return;
    busy.current = true;
    setPending(true);
    const generation = preview.generation;
    await new Promise<void>((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.applyMaterial(value, generation);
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
        title={t(`actions.${value.kind}`)}
        onOpenChange={(open) => {
          if (!open && !busy.current) onClose();
        }}
      />
      <div className="flex min-w-0 flex-col gap-4 p-5">
        <p className="text-sm font-medium">{course?.course.title}</p>
        {value.kind === A.WITHDRAW ? (
          <p className="text-sm font-semibold">
            {
              course?.versioning.history
                .find((item) => item.id === value.versionId)
                ?.content.lessons.find((item) => item.id === value.lessonId)?.title
            }{" "}
            · {course?.versioning.history.find((item) => item.id === value.versionId)?.number}
          </p>
        ) : null}
        <p className="rounded-control bg-info-subtle p-3 text-sm">
          {t(value.kind === A.WITHDRAW ? "withdrawImpact" : "metadataOnly")}
        </p>
        {sampleAction ? (
          <>
            <Selector
              label={t("course")}
              value={value.courseSlug}
              onChange={(courseSlug) =>
                setValue({
                  ...value,
                  courseSlug,
                  lessonId:
                    preview.model.courses.find((item) => item.course.slug === courseSlug)?.lessons[0]?.id ??
                    "",
                })
              }
              options={preview.model.courses
                .filter(preview.canRead)
                .map((item) => ({ value: item.course.slug, label: item.course.title }))}
            />
            <Selector
              label={t("sample")}
              value={value.sampleId}
              onChange={(sampleId) => setValue({ ...value, sampleId })}
              options={MATERIAL_SAMPLES.map((item) => ({ value: item.id, label: t(`samples.${item.id}`) }))}
            />
            <Selector
              label={t("lesson")}
              value={value.lessonId}
              onChange={(lessonId) => setValue({ ...value, lessonId })}
              options={(course?.lessons ?? []).map((item) => ({ value: item.id, label: item.title }))}
            />
          </>
        ) : null}
        <TextArea
          label={t("reason")}
          value={value.reason}
          onChange={(reason) => setValue({ ...value, reason })}
          rows={3}
          isRequired
        />
        {error ? (
          <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
            {tRoot(`errors.${error}`)}
          </p>
        ) : null}
        {error === INSTRUCTOR_ERRORS.CONFLICT ? (
          <CheckboxInput
            size="sm"
            label={t("reviewLatest")}
            value={false}
            onChange={(checked) => {
              if (checked) {
                setValue({
                  ...value,
                  expectedRevision:
                    value.kind === A.WITHDRAW
                      ? (course?.revision ?? 0)
                      : (preview.model.learningDocuments.find((item) => item.id === value.target)?.revision ??
                        0),
                  confirmed: false,
                });
                setError(null);
              }
            }}
          />
        ) : null}
        <CheckboxInput
          size="sm"
          label={t("confirm")}
          value={value.confirmed}
          onChange={(confirmed) => setValue({ ...value, confirmed })}
          isDisabled={pending}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={tRoot("cancel")} onClick={onClose} isDisabled={pending} />
          <Button
            variant="primary"
            label={t("confirmAction")}
            onClick={save}
            isDisabled={!value.confirmed || !value.reason.trim()}
            isLoading={pending}
          />
        </div>
      </div>
    </Dialog>
  );
}
