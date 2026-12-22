"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { Link, usePathname } from "@/i18n/navigation";
import { VIDEO_LESSON_ACTIONS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  lessonFromUpload,
  lessonFromView,
  lookUpVideo,
} from "@/entities/instructor/videoLessons/videoLessons.lookup";
import { LOOKUP_FAILURES } from "@/entities/instructor/videoLessons/videoLessons.constants";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { useLatest } from "@/shared/hooks/useLatest";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import {
  IMPORT_SOURCES,
  IMPORT_STEPS,
  useVideoImport,
  videoImport,
  type VideoImport,
} from "./videoImport.store";

/** The sample answers at once; each step stays long enough to be read. */
const STEP_MS = 900;
/** These are known as soon as the video is found; the other failures need its captions. */
const FOUND_FAILURES: ReadonlySet<string> = new Set([
  LOOKUP_FAILURES.UNAVAILABLE,
  LOOKUP_FAILURES.NOT_EMBEDDABLE,
]);

/**
 * Turns the video being prepared into a draft lesson, on whichever studio page the teacher is. On the
 * page that asked it opens the draft; anywhere else it says so in a toast.
 */
export function VideoImportWatcher() {
  const t = useTranslations("videoLessons.create"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview(),
    { open, onLinkClick } = useOpenDocument(),
    pathname = usePathname(),
    showToast = useAppToast(),
    job = useVideoImport();

  const isWaiting = pathname === STUDIO_ROUTES.studioNewVideoLesson;

  function finish(content: VideoLessonDraft) {
    videoImport.clear();
    const result = preview.applyVideoLesson(
      { kind: VIDEO_LESSON_ACTIONS.CREATE, isDraft: true, content },
      preview.generation,
    );
    const lesson = result.ok ? result.model.videoLessons[0] : undefined;
    if (!lesson) {
      showToast({ body: t("failed"), tone: TOAST_TONES.ERROR });
      return;
    }
    const href = STUDIO_ROUTES.studioEditVideoLesson(lesson.id);
    if (isWaiting) open(href);
    else
      showToast({
        body: (
          <span className="flex flex-col items-start gap-1">
            <span>{t("ready", { title: lesson.title || t("untitled") })}</span>
            <Link href={href} onClick={onLinkClick(href)} className="text-accent font-semibold underline">
              {t("openDraft")}
            </Link>
          </span>
        ),
      });
  }

  function advance({ source, step }: VideoImport) {
    if (source.kind === IMPORT_SOURCES.UPLOAD) {
      if (step === IMPORT_STEPS.FIND) videoImport.moveTo(IMPORT_STEPS.CAPTIONS);
      else if (step === IMPORT_STEPS.CAPTIONS) videoImport.moveTo(IMPORT_STEPS.SPLIT);
      else finish(lessonFromUpload(source.fileName, source.language, source.cues, locale));
      return;
    }
    const result = lookUpVideo(source.videoId, source.language);
    if (!result.ok && (step !== IMPORT_STEPS.FIND || FOUND_FAILURES.has(result.failure))) {
      videoImport.fail({ reason: result.failure, languages: result.languages ?? [] });
      if (!isWaiting) showToast({ body: t(`failures.${result.failure}`), tone: TOAST_TONES.ERROR });
      return;
    }
    if (step === IMPORT_STEPS.FIND) videoImport.moveTo(IMPORT_STEPS.CAPTIONS);
    else if (step === IMPORT_STEPS.CAPTIONS) videoImport.moveTo(IMPORT_STEPS.SPLIT);
    else if (result.ok) finish(lessonFromView(result.view, source.language, locale));
  }

  const advanceRef = useLatest(advance);
  // Stands in for the backend's job: a timer is the external system that moves it along.
  useEffect(() => {
    if (!job || job.failure) return undefined;
    const timer = window.setTimeout(() => advanceRef.current(job), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [job, advanceRef]);

  return null;
}
