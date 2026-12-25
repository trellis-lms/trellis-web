"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import type { Locale } from "@/i18n/routing";
import { useRouter } from "@/i18n/navigation";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { VIDEO_LESSON_ACTIONS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  findVideoLesson,
  studentsWorkingOn,
  videoLessonErrorKey,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import { findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatTime } from "@/shared/lib/format";
import { TrailName } from "@/shared/navigation/TrailName";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { AFTER_SAVE, LessonEditorView, type AfterSave } from "./LessonEditorView";
import { useLessonDraft } from "./useLessonDraft";
import { glossaryLookup } from "@/entities/instructor/videoLessons/videoLessons.drafts";

/** Check what was picked for you, change a few things, then give it to a class. */
export function VideoLessonEditor({ lessonId }: { lessonId: string }) {
  const t = useTranslations("videoLessons.detail"),
    preview = useInstructorPreview();
  const lesson = findVideoLesson(preview.model, lessonId);
  if (!lesson || lesson.ownerId !== preview.userId)
    return (
      <EmptyState
        title={t("notFoundTitle")}
        description={t("notFoundNote")}
        actions={<Button variant="secondary" label={t("toList")} href={STUDIO_ROUTES.studioVideoLessons} />}
      />
    );
  return (
    <>
      <TrailName name={lesson.title || t("untitled")} />
      <Editor key={lesson.id} lesson={lesson} />
    </>
  );
}

function Editor({ lesson }: { lesson: VideoLesson }) {
  const t = useTranslations("videoLessons.editor"),
    tErrors = useTranslations("videoLessons.errors"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview(),
    router = useRouter(),
    showToast = useAppToast();
  const { content, change, cancel, isDirty } = useLessonDraft(lesson);
  const [error, setError] = useState<InstructorError | null>(null);
  const savedAt = lesson.isDraft ? lesson.updatedAt : lesson.pending?.at;

  function save(next: AfterSave) {
    cancel();
    const result = preview.applyVideoLesson(
      { kind: VIDEO_LESSON_ACTIONS.SAVE, lessonId: lesson.id, content },
      preview.generation,
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (next === AFTER_SAVE.LESSON) showToast({ body: t("saved") });
    router.push(
      next === AFTER_SAVE.ASSIGN
        ? STUDIO_ROUTES.studioAssignVideoLesson(lesson.id)
        : STUDIO_ROUTES.studioVideoLesson(lesson.id),
    );
  }

  function discard() {
    cancel();
    preview.applyVideoLesson({ kind: VIDEO_LESSON_ACTIONS.DISCARD, lessonId: lesson.id }, preview.generation);
    showToast({ body: t(lesson.isDraft ? "draftDeleted" : "changesDropped") });
    router.push(
      lesson.isDraft ? STUDIO_ROUTES.studioVideoLessons : STUDIO_ROUTES.studioVideoLesson(lesson.id),
    );
  }

  return (
    <LessonEditorView
      lesson={lesson}
      content={content}
      onChange={change}
      meaningOf={glossaryLookup(findVideoFixture(content.videoId)?.glossary ?? {}, locale)}
      draftStatus={
        isDirty ? t("saving") : savedAt ? t("savedAt", { time: formatTime(savedAt, locale) }) : t("noChanges")
      }
      canDiscard={savedAt !== undefined}
      working={lesson.isDraft ? 0 : studentsWorkingOn(preview.model, lesson, preview.classNow)}
      error={error ? tErrors(videoLessonErrorKey(error)) : null}
      onSave={save}
      onDiscard={discard}
    />
  );
}
