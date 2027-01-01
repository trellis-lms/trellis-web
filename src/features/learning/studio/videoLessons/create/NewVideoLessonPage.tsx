"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { VIDEO_LESSON_ACTIONS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { lookUpVideo } from "@/entities/instructor/videoLessons/videoLessons.lookup";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { IMPORT_SOURCES, IMPORT_STEPS, useVideoImport, videoImport } from "../import/videoImport.store";
import { AddVideoPanel } from "./AddVideoPanel";
import { NewLessonFrame } from "./NewLessonFrame";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";

// Only shown once an import is running, so the first paint of the form does not carry it.
const ImportProgress = dynamic(() => import("./ImportProgress").then((m) => m.ImportProgress), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-40" />
    </LoadingRegion>
  ),
});

const LibraryShelf = dynamic(() => import("./LibraryShelf").then((m) => m.LibraryShelf), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-40" />
    </LoadingRegion>
  ),
});

/** Bring a video in: paste a link, drop a file, or pick one whose captions are already here. */
export function NewVideoLessonPage() {
  const t = useTranslations("videoLessons.create"),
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
    <NewLessonFrame>
      {job && !job.failure ? (
        <ImportProgress
          source={job.source}
          step={job.step}
          facts={
            job.source.kind === IMPORT_SOURCES.LINK && job.step !== IMPORT_STEPS.FIND
              ? lookUpVideo(job.source.videoId, job.source.language).facts
              : undefined
          }
          note={t("leaveNote")}
          onCancel={videoImport.clear}
        />
      ) : (
        // A new failure or a finished job starts the form again with what the teacher pasted.
        <AddVideoPanel failed={job} takesVideoFiles onStart={videoImport.start} onReady={open} />
      )}
      <LibraryShelf
        drafts={preview.model.videoLessons
          .filter((lesson) => lesson.ownerId === preview.userId && lesson.isDraft)
          .map((lesson) => ({
            ...lesson,
            sentenceCount: lesson.keyCueIndexes.length,
            wordCount: lesson.vocabulary.length,
          }))}
        isBusy={isOpening || Boolean(job && !job.failure)}
        onReady={open}
      />
    </NewLessonFrame>
  );
}
