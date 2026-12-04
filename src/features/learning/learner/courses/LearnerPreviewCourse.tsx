"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  learnerCanOpenCourse,
  learnerCanOpenLesson,
  learnerCanReadSource,
} from "@/entities/learning/preview/learnerPreview.selectors";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { LessonSaveItems } from "../library/LessonSaveItems";
import { PRONUNCIATION_PROMPTS } from "@/entities/learning/pronunciation/pronunciation.fixtures";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
export function LearnerPreviewCourse({
  courseSlug,
  requestedLesson,
}: {
  courseSlug: string;
  requestedLesson?: string;
}) {
  const t = useTranslations("learnerPractice"),
    preview = useLearnerPreview();
  const course = preview.model.courses.find(
    (item) => item.slug === courseSlug && learnerCanOpenCourse(preview.persona, preview.access, item),
  );
  const selectedId = requestedLesson ?? preview.selectedLessons[courseSlug] ?? course?.currentLessonId;
  const lesson = course?.lessons.find(
    (item) =>
      item.id === selectedId && learnerCanOpenLesson(preview.persona, preview.access, course, item.id),
  );
  if (!course || !lesson)
    return <EmptyState title={t("states.notFound")} description={t("states.notFoundNote")} />;
  const sources = preview.model.sources.filter(
    (item) =>
      lesson.sourceIds.includes(item.id) &&
      learnerCanReadSource(preview.model, preview.persona, preview.access, item),
  );
  const canRead = sources.length === lesson.sourceIds.length;
  const voicePrompt = PRONUNCIATION_PROMPTS.find(
    (item) => item.courseSlug === course.slug && item.lessonId === lesson.id,
  );
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Button size="sm" variant="ghost" label={t("backHome")} href={R.home} />
      <header>
        <p className="text-xs text-fg-brand">{t("edition", { version: course.version })}</p>
        <h1 className="mt-2 text-2xl font-semibold break-words">{course.title}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("courseNote")}</p>
      </header>
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label={t("lessons")} className="min-w-0 rounded-card border border-border bg-canvas p-4">
          <h2 className="mb-3 text-sm font-semibold">{t("lessons")}</h2>
          <ul className="space-y-2">
            {course.lessons.map((item) => {
              const allowed = learnerCanOpenLesson(preview.persona, preview.access, course, item.id);
              return (
                <li key={item.id}>
                  <Button
                    className="w-full justify-start"
                    size="sm"
                    variant={item.id === lesson.id ? "secondary" : "ghost"}
                    label={item.title}
                    href={allowed ? R.lesson(course.slug, item.id) : undefined}
                    isDisabled={!allowed}
                  />
                  {!allowed ? (
                    <p className="mt-1 px-3 text-xs text-fg-subtle">{t("lessonUnavailable")}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </nav>
        <article className="min-w-0 rounded-card border border-border bg-surface p-5 md:p-6">
          <p className="text-xs font-medium text-fg-brand">
            {t("lessonDuration", { minutes: lesson.minutes })}
          </p>
          <h2 className="mt-2 text-xl font-semibold">{lesson.title}</h2>
          {canRead ? (
            <div className="mt-5 space-y-4 text-base leading-relaxed">
              {lesson.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-control bg-warning-subtle p-3 text-sm">{t("sourceUnavailable")}</p>
          )}
          {canRead ? <LessonSaveItems sourceIds={lesson.sourceIds} /> : null}
          {canRead ? (
            <section className="mt-5 flex flex-wrap gap-2">
              <Button size="sm" label={t("askTutor")} href={R.tutorLesson(course.slug, lesson.id)} />
              {voicePrompt ? (
                <Button size="sm" label={t("practiceVoice")} href={R.pronunciationPrompt(voicePrompt.id)} />
              ) : null}
            </section>
          ) : null}
          <details className="mt-6 border-t border-border pt-4">
            <summary className="cursor-pointer text-sm font-medium">{t("sources")}</summary>
            <ul className="mt-3 space-y-3">
              {sources.map((source) => (
                <li key={source.id}>
                  <p className="text-sm font-medium">{source.title}</p>
                  <p className="mt-1 text-xs text-fg-muted">{t("edition", { version: source.version })}</p>
                </li>
              ))}
            </ul>
          </details>
          <p className="mt-5 rounded-control bg-info-subtle p-3 text-xs leading-relaxed text-fg-muted">
            {t("officialNote")}
          </p>
        </article>
      </div>
    </div>
  );
}
