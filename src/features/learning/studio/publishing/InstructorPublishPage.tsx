"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Badge } from "@astryxdesign/core/Badge";
import { PREFLIGHT_CHECKS } from "@/entities/instructor/courses/courseVersion.constants";
import { coursePreflight } from "@/entities/instructor/courses/courseVersion.preview";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { CourseVersionControls } from "../versions/CourseVersionControls";
const PublishDialog = dynamic(() =>
  import("./PublishCourseDialog").then((module) => module.PublishCourseDialog),
);
export function InstructorPublishPage({ courseSlug }: { courseSlug: string }) {
  const t = useTranslations("instructor");
  const preview = useInstructorPreview();
  const record = preview.model.courses.find(
    (item) => item.course.slug === courseSlug && preview.canRead(item),
  );
  const [open, setOpen] = useState(false);
  const [published, setPublished] = useState<number | null>(null);
  if (!record)
    return <EmptyState title={t("states.notFound")} description={t("states.notFoundDescription")} />;
  const draft = record.versioning.draft;
  const checks = coursePreflight(
    record,
    preview.hasUnsaved(record),
    preview.model.questionBank,
    preview.model.learningDocuments,
    preview.model.withdrawals,
  );
  const ready = checks.every((item) => item.passed);
  const canPublish = instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.COURSE_PUBLISH);
  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-5">
      <header>
        <Button
          size="sm"
          variant="ghost"
          label={t("versions.back")}
          href={STUDIO_ROUTES.studioCourse(courseSlug)}
        />
        <h1 className="mt-4 text-2xl font-semibold">{t("preflight.title")}</h1>
        <p className="mt-1 text-sm text-fg-muted">{record.course.title}</p>
      </header>
      {published !== null ? (
        <p role="status" className="rounded-control bg-success-subtle p-4 text-sm text-success">
          {t("preflight.published", { number: published })}
        </p>
      ) : null}
      {!draft ? (
        <section className="rounded-card border border-border bg-surface p-5">
          <h2 className="font-semibold">{t("versions.noDraft")}</h2>
          <p className="mt-2 text-sm text-fg-muted">{t("versions.createNote")}</p>
          <div className="mt-4">
            <CourseVersionControls record={record} />
          </div>
        </section>
      ) : (
        <>
          <section className="rounded-card border border-border bg-info-subtle p-5">
            <h2 className="font-semibold">{t("versions.number", { number: draft.number })}</h2>
            <p className="mt-2 text-sm">{draft.summary}</p>
            <p className="mt-2 text-sm text-fg-muted">{t("preflight.description")}</p>
          </section>
          <section className="rounded-card border border-border bg-surface p-5">
            <h2 className="text-lg font-semibold">{t("preflight.checksTitle")}</h2>
            <ul className="mt-4 space-y-3">
              {checks.map((check) => (
                <li key={check.id} className="rounded-control border border-border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{t(`preflight.checks.${check.id}.title`)}</h3>
                    <Badge
                      variant={check.passed ? "success" : "warning"}
                      label={t(check.passed ? "preflight.pass" : "preflight.blocked")}
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-fg-muted">
                    {t(`preflight.checks.${check.id}.${check.passed ? "pass" : "fix"}`)}
                  </p>
                  {!check.passed && check.id !== PREFLIGHT_CHECKS.SOURCE ? (
                    <Button
                      className="mt-3"
                      variant="secondary"
                      size="sm"
                      label={t("preflight.fix")}
                      href={STUDIO_ROUTES.studioCourse(courseSlug)}
                      onClick={() => preview.selectVersion(record, draft.id)}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
          <p className="rounded-control bg-canvas p-4 text-sm text-fg-muted">{t("versions.referenceNote")}</p>
          {!canPublish ? (
            <p className="text-sm text-fg-muted">{t("preflight.permission")}</p>
          ) : (
            <Button
              variant="primary"
              label={t("preflight.publish")}
              isDisabled={!ready}
              onClick={() => {
                setOpen(true);
              }}
            />
          )}
        </>
      )}
      <Button
        size="sm"
        variant="secondary"
        label={t("versions.title")}
        href={STUDIO_ROUTES.studioVersions(courseSlug)}
      />
      {open ? <PublishDialog record={record} onClose={setOpen} onPublished={setPublished} /> : null}
    </div>
  );
}
