"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import type { InstructorCourse } from "@/entities/instructor/model/instructor.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useRouter } from "@/i18n/navigation";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const DraftDialog = dynamic(() =>
  import("./CreateCourseDraftDialog").then((module) => module.CreateCourseDraftDialog),
);
export function CourseVersionControls({ record }: { record: InstructorCourse }) {
  const t = useTranslations("instructor");
  const preview = useInstructorPreview();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const draft = record.versioning.draft;
  return (
    <>
      {draft ? (
        <Button
          size="sm"
          variant="secondary"
          label={t("versions.openDraft")}
          onClick={() => {
            preview.selectVersion(record, draft.id);
            router.push(STUDIO_ROUTES.studioCourse(record.course.slug));
          }}
        />
      ) : preview.canEdit ? (
        <Button size="sm" variant="primary" label={t("versions.create")} onClick={() => setOpen(true)} />
      ) : null}
      {open ? <DraftDialog record={record} onClose={setOpen} /> : null}
    </>
  );
}
