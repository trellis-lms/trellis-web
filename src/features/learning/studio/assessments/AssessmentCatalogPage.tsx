"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const StandaloneBuilder = dynamic(() =>
  import("./StandaloneAssessmentBuilder").then((module) => module.StandaloneAssessmentBuilder),
);
const Settings = dynamic(() =>
  import("./AssessmentSettingsDialog").then((module) => module.AssessmentSettingsDialog),
);
export function AssessmentCatalogPage() {
  const tSessions = useTranslations("instructor.sessions");
  const tExam = useTranslations("examBuilder");
  const t = useTranslations("instructor.assessments"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const courses = preview.model.courses.filter(preview.canRead);
  const [selected, setSelected] = useState(courses[0]?.course.slug ?? "");
  const [edit, setEdit] = useState<{ courseSlug: string; assessmentId: string | null } | null>(null);
  if (!instructorCan(preview.persona, C.QUESTION_READ))
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const course = courses.find((item) => item.course.slug === selected);
  const writable = instructorCan(preview.persona, C.ASSESSMENT_WRITE) && Boolean(course?.versioning.draft);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            label={tSessions("title")}
            href={STUDIO_ROUTES.studioSessions}
          />
          <Button
            size="sm"
            variant="secondary"
            label={t("reviewAttempts")}
            href={STUDIO_ROUTES.studioAttemptReviews}
          />
          <Button
            size="sm"
            variant="secondary"
            label={tExam("entry")}
            href={STUDIO_ROUTES.studioAssessmentFromText}
          />
          {writable ? (
            <Button
              size="sm"
              variant="primary"
              label={t("create")}
              onClick={() => setEdit({ courseSlug: selected, assessmentId: null })}
            />
          ) : null}
        </div>
      </header>
      <StandaloneBuilder />
      {courses.length ? (
        <Selector
          label={t("course")}
          value={selected}
          onChange={setSelected}
          options={courses.map((item) => ({ value: item.course.slug, label: item.course.title }))}
        />
      ) : null}
      <ul className="divide-y divide-border rounded-card border border-border bg-surface px-5">
        {course?.versioning.assessments.map((item) => (
          <li key={item.id} className="flex min-w-0 flex-wrap items-center justify-between gap-4 py-5">
            <div className="min-w-0 flex-1 basis-48">
              <h2 className="text-base font-semibold">{item.title}</h2>
              <p className="mt-2 text-xs text-fg-muted">
                {t("questionCount", { count: item.questionRevisionIds.length })}
              </p>
              <p className="mt-1 text-xs text-fg-muted">
                {t("durationValue", {
                  minutes: item.settings?.durationMinutes ?? 30,
                  attempts: item.settings?.maxAttempts ?? 1,
                })}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                label={t("questions")}
                href={STUDIO_ROUTES.studioAssessment(item.id)}
              />
              <Button
                size="sm"
                variant="secondary"
                label={t("preview")}
                href={STUDIO_ROUTES.studioAssessmentPreview(item.id)}
              />
              {writable ? (
                <Button
                  size="sm"
                  variant="ghost"
                  label={t("settings")}
                  onClick={() => setEdit({ courseSlug: selected, assessmentId: item.id })}
                />
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {course && !course.versioning.assessments.length ? (
        <EmptyState title={t("empty")} description={t("emptyNote")} />
      ) : null}
      {edit ? <Settings {...edit} onClose={() => setEdit(null)} /> : null}
    </div>
  );
}
