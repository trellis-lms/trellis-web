"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import { VIDEO_LESSON_ACTIONS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  lessonFromView,
  libraryVideos,
  type LibraryVideo,
} from "@/entities/instructor/videoLessons/videoLessons.lookup";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { ArrowLeft } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { useVideoImport, videoImport } from "../import/videoImport.store";
import { AddVideoPanel } from "./AddVideoPanel";
import { ImportProgress } from "./ImportProgress";
import { VideoShelf } from "./VideoShelf";
import { TrailName } from "@/shared/navigation/TrailName";

/** Bring a video in: paste a link, drop a file, or pick one whose captions are already here. */
export function NewVideoLessonPage() {
  const t = useTranslations("videoLessons.create"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview(),
    { open: openDocument } = useOpenDocument(),
    showToast = useAppToast(),
    job = useVideoImport();
  // Going back from the review page would otherwise create the same draft again on every quick click.
  const [isOpening, setOpening] = useState(false);

  function open(content: VideoLessonDraft) {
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
    setOpening(true);
    openDocument(STUDIO_ROUTES.studioEditVideoLesson(lesson.id));
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="min-w-0">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2"
          icon={<Icon icon={ArrowLeft} size="sm" />}
          label={t("toList")}
          href={STUDIO_ROUTES.studioVideoLessons}
        />
        <TrailName name={t("title")} />
        <h1 className="mt-2 text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 max-w-3xl text-sm text-fg-muted">{t("description")}</p>
      </header>
      <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
        {job && !job.failure ? (
          <ImportProgress job={job} />
        ) : (
          // A new failure or a finished job starts the form again with what the teacher pasted.
          <AddVideoPanel failed={job} onReady={open} />
        )}
        <VideoShelf
          videos={libraryVideos()}
          drafts={preview.model.videoLessons.filter(
            (lesson) => lesson.ownerId === preview.userId && lesson.isDraft,
          )}
          isBusy={isOpening || Boolean(job && !job.failure)}
          onPick={(video: LibraryVideo) => open(lessonFromView(video.view, video.language, locale))}
        />
      </div>
    </div>
  );
}
