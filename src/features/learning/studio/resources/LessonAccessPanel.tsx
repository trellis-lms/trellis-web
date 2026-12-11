"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import {
  MATERIAL_ACTIONS,
  MATERIAL_SAMPLE_IDS,
  MATERIAL_ACCESS_PATHS,
} from "@/entities/instructor/materials/material.constants";
import { lessonWithdrawn, canReadDocument } from "@/entities/instructor/materials/material.selectors";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const ActionDialog = dynamic(() =>
  import("./MaterialActionDialog").then((module) => module.MaterialActionDialog),
);
export function LessonAccessPanel({
  courseSlug,
  versionId,
  lessonId,
}: {
  courseSlug: string;
  versionId: string;
  lessonId: string;
}) {
  const t = useTranslations("instructor.materials"),
    preview = useInstructorPreview();
  const [open, setOpen] = useState(false),
    [checked, setChecked] = useState(false);
  const course = preview.model.courses.find((item) => item.course.slug === courseSlug);
  if (!course || !preview.canRead(course)) return null;
  const version = course.versioning.history.find((item) => item.id === versionId);
  const blocked = lessonWithdrawn(preview.model, courseSlug, versionId, lessonId);
  const sourceReference = version ? version.content.sourceReference : course.sourceReference;
  const source = preview.model.learningDocuments.find(
    (item) =>
      item.sourceId === sourceReference?.datasetId &&
      item.version === sourceReference?.version &&
      canReadDocument(preview.model, preview.persona, item),
  );
  return (
    <section className="min-w-0 rounded-card border border-border bg-surface p-5">
      <h2 className="text-lg font-semibold">{t("lessonAccess")}</h2>
      {source ? (
        <Button
          className="mt-3"
          size="sm"
          variant="secondary"
          label={t("sourceLink", { name: source.fileName })}
          href={STUDIO_ROUTES.studioResource(source.id)}
        />
      ) : (
        <Button
          className="mt-3"
          size="sm"
          variant="secondary"
          label={t("title")}
          href={STUDIO_ROUTES.studioResources}
        />
      )}
      <p className="mt-3 text-sm text-fg-muted">{t(blocked ? "withdrawn" : "accessNote")}</p>
      {blocked ? (
        <>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {MATERIAL_ACCESS_PATHS.map((key) => (
              <li key={key} className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
                {t(`blockedPaths.${key}`)}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-fg-muted">{t("cleanupPending")}</p>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm">{t("staleScenario")}</summary>
            <Button
              className="mt-3"
              size="sm"
              variant="secondary"
              label={t("tryStale")}
              onClick={() => setChecked(true)}
            />
            {checked ? (
              <p role="status" className="mt-3 text-sm text-danger">
                {t("staleDenied")}
              </p>
            ) : null}
          </details>
        </>
      ) : version && instructorCan(preview.persona, C.COURSE_PUBLISH) ? (
        <Button
          className="mt-4"
          size="sm"
          variant="secondary"
          label={t("actions.withdrawLesson")}
          onClick={() => setOpen(true)}
        />
      ) : (
        <p className="mt-3 text-xs text-fg-muted">{t("selectPublished")}</p>
      )}
      {open ? (
        <ActionDialog
          command={{
            kind: MATERIAL_ACTIONS.WITHDRAW,
            target: "",
            courseSlug,
            lessonId,
            versionId,
            sampleId: MATERIAL_SAMPLE_IDS.CLEAN,
            expectedRevision: course.revision,
            reason: "",
            confirmed: false,
          }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </section>
  );
}
