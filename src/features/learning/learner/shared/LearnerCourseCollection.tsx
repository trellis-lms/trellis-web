"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  learnerOwnsCourse,
  learnerCanOpenCourse,
  learnerCanOpenLesson,
} from "@/entities/learning/preview/learnerPreview.selectors";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { CourseArtwork } from "../../shared/CourseArtwork";
import { useLearnerPreview } from "./LearnerPreviewContext";
export function LearnerCourseCollection() {
  const t = useTranslations("learnerPractice"),
    preview = useLearnerPreview();
  const courses = preview.model.courses.filter((item) => learnerOwnsCourse(preview.persona, item));
  const available = courses.filter((item) => learnerCanOpenCourse(preview.persona, preview.access, item));
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{t("continueTitle")}</h2>
        <p className="text-xs text-fg-muted">{t("courseCount", { count: available.length })}</p>
      </div>
      <ul className="grid min-w-0 gap-4 lg:grid-cols-2">
        {courses.map((course) => {
          const canOpen = learnerCanOpenCourse(preview.persona, preview.access, course);
          const lesson = course.lessons.find((item) => item.id === course.currentLessonId);
          const canResume =
            lesson && learnerCanOpenLesson(preview.persona, preview.access, course, lesson.id);
          return (
            <li
              key={course.slug}
              className="min-w-0 overflow-hidden rounded-card border border-border bg-surface"
            >
              <div className="relative aspect-video">
                <CourseArtwork art={course.art} title={course.title} className="absolute inset-0" />
              </div>
              <div className="p-5">
                <p className="text-xs font-medium text-fg-brand">{t("freeCourse")}</p>
                <h3 className="mt-2 text-lg font-semibold break-words">{course.title}</h3>
                <p className="mt-2 text-sm text-fg-muted">{lesson?.title}</p>
                <div className="mt-4">
                  <ProgressBar label={t("completion")} value={course.progress} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    label={t("continue")}
                    href={canResume ? R.lesson(course.slug, lesson.id) : undefined}
                    isDisabled={!canResume}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    label={t("viewCourse")}
                    href={canOpen ? R.course(course.slug) : undefined}
                    isDisabled={!canOpen}
                  />
                </div>
                {!canOpen ? <p className="mt-3 text-xs text-danger">{t("accessUnavailable")}</p> : null}
              </div>
            </li>
          );
        })}
      </ul>
      {!courses.length ? (
        <EmptyState title={t("states.notFound")} description={t("states.notFoundNote")} />
      ) : null}
    </section>
  );
}
