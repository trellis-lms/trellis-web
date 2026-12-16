"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { versionContent } from "@/entities/instructor/courses/courseVersion.preview";
import { CourseVersionControls } from "../versions/CourseVersionControls";
import { InstructorLessonRules } from "../lessons/InstructorLessonRules";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ArrowLeft, BookOpen, FileText } from "@/ui/icons/lucide";
import { Link } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { cn } from "@/ui/lib/cn";
import { StartPreviewAction } from "@/features/preview/shared/StartPreviewAction";
import { CourseArtwork } from "../../shared/CourseArtwork";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import dynamic from "next/dynamic";
const LessonToolPanel = dynamic(() =>
  import("../resources/LessonToolPanel").then((module) => module.LessonToolPanel),
);
const LessonAccessPanel = dynamic(() =>
  import("../resources/LessonAccessPanel").then((module) => module.LessonAccessPanel),
);
import { InstructorCourseOverview } from "./InstructorCourseOverview";
import { InstructorLessonEditor } from "../lessons/InstructorLessonEditor";

export function InstructorCourseWorkspace({ courseSlug }: { courseSlug: string }) {
  const t = useTranslations("instructor");
  const tLearning = useTranslations("learning");
  const preview = useInstructorPreview();
  const record = preview.model.courses.find(
    (item) => item.course.slug === courseSlug && preview.canRead(item),
  );
  if (!record) {
    return <EmptyState title={t("states.notFound")} description={t("states.notFoundDescription")} />;
  }
  const versionId = preview.selectedVersion(record);
  const content = versionContent(record, versionId);
  if (!content)
    return <EmptyState title={t("states.notFound")} description={t("states.notFoundDescription")} />;
  const readOnly = !preview.canEdit || versionId !== record.versioning.draft?.id;
  const course = content.course;
  const selectedId = preview.selectedLesson(record);
  const lesson = content.lessons.find((item) => item.id === selectedId);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Link
        href={STUDIO_ROUTES.studio}
        className="inline-flex items-center gap-2 self-start text-sm font-medium text-fg-brand"
      >
        <Icon icon={ArrowLeft} size="sm" />
        {t("course.back")}
      </Link>
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-card border border-border bg-surface p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
        <CourseArtwork
          art={course.art}
          title={course.title}
          className="size-12 shrink-0 rounded-control sm:size-16"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-fg-brand">{t("course.title")}</p>
          <h1 className="mt-1 text-2xl font-semibold break-words">{course.title}</h1>
          <p className="mt-2 text-sm text-fg-muted">
            {course.subject ?? (course.language ? tLearning(`languages.${course.language}`) : "")}
          </p>
        </div>
        <div className="col-start-2 flex flex-wrap items-center gap-2 justify-self-start sm:col-start-auto sm:justify-self-end">
          <p className="rounded-control bg-info-subtle px-3 py-2 text-xs font-medium text-fg-brand">
            {tLearning(`studio.publishStates.${course.publishState}`)}
          </p>
          <StartPreviewAction courseCode={courseSlug} />
        </div>
      </header>
      <section className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4">
        <Selector
          label={t("versions.selected")}
          value={versionId}
          options={[
            ...record.versioning.history.map((item) => ({
              value: item.id,
              label: t("versions.entry", { number: item.number, state: t(`versions.states.${item.state}`) }),
            })),
            ...(record.versioning.draft
              ? [
                  {
                    value: record.versioning.draft.id,
                    label: t("versions.entry", {
                      number: record.versioning.draft.number,
                      state: t("versions.states.draft"),
                    }),
                  },
                ]
              : []),
          ]}
          onChange={(id) => preview.selectVersion(record, id)}
        />
        {versionId !== record.versioning.draft?.id ? (
          <p className="text-sm text-fg-muted">{t("versions.readOnly")}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            label={t("versions.title")}
            href={STUDIO_ROUTES.studioVersions(courseSlug)}
          />
          <Button
            size="sm"
            variant="secondary"
            label={t("preflight.title")}
            href={STUDIO_ROUTES.studioPublish(courseSlug)}
          />
          <CourseVersionControls record={record} />
          {versionId === record.versioning.draft?.id
            ? content.assessments.map((assessment) => (
                <Button
                  key={assessment.id}
                  size="sm"
                  variant="secondary"
                  label={t("questions.openAssessment")}
                  href={STUDIO_ROUTES.studioAssessment(assessment.id)}
                />
              ))
            : null}
        </div>
      </section>
      <InstructorCourseOverview
        key={`${versionId}:overview`}
        record={record}
        document={course.descriptionDocument}
        readOnly={readOnly || !preview.canEdit}
      />
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <section className="min-w-0 rounded-card border border-border bg-surface p-4">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Icon icon={BookOpen} size="sm" />
            {t("course.outline")}
          </h2>
          <nav aria-label={t("course.lessonNavigation")} className="mt-4">
            <ul className="flex flex-col gap-4">
              {course.modules.map((module) => (
                <li key={module.id}>
                  <h3 className="mb-2 text-xs font-semibold text-fg-muted">{module.title}</h3>
                  {module.lessons.length ? (
                    <ul className="flex flex-col gap-1">
                      {module.lessons.map((item) => (
                        <li key={item.id}>
                          <Button
                            variant="ghost"
                            size="sm"
                            label={t("course.lessonLabel", { number: item.number, title: item.title })}
                            tooltip={item.title}
                            aria-current={item.id === selectedId ? "true" : undefined}
                            className={cn(
                              "w-full justify-start text-left",
                              item.id === selectedId && "bg-info-subtle text-fg-brand",
                            )}
                            icon={<Icon icon={FileText} size="sm" />}
                            onClick={() => preview.selectLesson(record, item.id)}
                          />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-fg-muted">{t("course.emptyModule")}</p>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </section>
        {lesson ? (
          <div className="flex min-w-0 flex-col gap-4" key={`${versionId}:${lesson.id}`}>
            <InstructorLessonEditor
              key={`${record.course.slug}:${lesson.id}`}
              record={record}
              readOnly={readOnly}
              lesson={lesson}
            />
            <LessonToolPanel
              key={`${versionId}:${lesson.id}`}
              courseSlug={courseSlug}
              lessonId={lesson.id}
              versionId={versionId}
            />
            <LessonAccessPanel courseSlug={courseSlug} versionId={versionId} lessonId={lesson.id} />
            <InstructorLessonRules
              record={record}
              lessonId={lesson.id}
              content={content}
              readOnly={readOnly}
            />
          </div>
        ) : (
          <EmptyState title={t("course.noLesson")} description={t("course.noLessonDescription")} />
        )}
      </div>
    </div>
  );
}
