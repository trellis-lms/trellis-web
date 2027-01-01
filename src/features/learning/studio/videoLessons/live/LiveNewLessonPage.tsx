"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  LESSON_SORTS,
  LESSON_STATUSES,
  DEFAULT_LESSON_FILTER,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { LOOKUP_FAILURES } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { BACKEND_TRANSCRIPT_STATUSES as STATUS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { useRequestVideoTranscript } from "@/entities/learning/videoStudy/videoStudy.queries";
import { useStudiedTranscript } from "@/entities/learning/videoStudy/videoStudy.studied";
import { DRAFT_SHELF_SIZE } from "@/entities/videoLessons/videoLessons.constants";
import { lessonFromTranscript, lookupFailureOf } from "@/entities/videoLessons/videoLessons.create";
import { toLessonBody, toLessonCard, toLessonQuery } from "@/entities/videoLessons/videoLessons.mappers";
import { useCreateVideoLesson, useVideoLessons } from "@/entities/videoLessons/videoLessons.queries";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { useLatest } from "@/shared/hooks/useLatest";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { randomId } from "@/shared/lib/id";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { AddVideoPanel } from "../create/AddVideoPanel";
import { NewLessonFrame } from "../create/NewLessonFrame";
import { DraftShelf } from "../create/VideoShelf";
import {
  IMPORT_SOURCES,
  IMPORT_STEPS,
  type ImportFailure,
  type ImportSource,
} from "../import/videoImport.store";
import { ASKED_LANGUAGE_QUERY } from "./OwnLanguageNotice";
import { useLessonErrorText } from "./useLessonErrorText";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";

// Only shown once a link was sent, so the first paint of the form does not carry it.
const ImportProgress = dynamic(() => import("../create/ImportProgress").then((m) => m.ImportProgress), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-40" />
    </LoadingRegion>
  ),
});

const DRAFTS = toLessonQuery({
  ...DEFAULT_LESSON_FILTER,
  status: LESSON_STATUSES.DRAFT,
  sort: LESSON_SORTS.UPDATED,
});

/** Bring a video in: the server fetches the captions of a link, or the teacher brings a caption file. */
export function LiveNewLessonPage() {
  const t = useTranslations("videoLessons.create"),
    locale = useLocale() as Locale,
    errorText = useLessonErrorText(),
    showToast = useAppToast(),
    { open: openDocument } = useOpenDocument();
  const [source, setSource] = useState<ImportSource | null>(null);
  const request = useRequestVideoTranscript();
  const polled = useStudiedTranscript(request.data?.id);
  // An answer that only names the video's own captions is not the outcome: those are read first.
  const transcript = polled.data ?? (request.data?.fallbackTranscriptId ? undefined : request.data);
  const create = useCreateVideoLesson();
  const drafts = useVideoLessons(DRAFTS, DRAFT_SHELF_SIZE);

  function start(next: ImportSource) {
    if (next.kind !== IMPORT_SOURCES.LINK) return;
    setSource(next);
    create.reset();
    request.mutate({ videoId: next.videoId, language: next.language });
  }
  function cancel() {
    setSource(null);
    request.reset();
  }
  function save(draft: VideoLessonDraft) {
    create.mutate(
      { content: toLessonBody(draft), key: randomId("video-lesson-") },
      {
        onSuccess: (lesson) => {
          const editor = STUDIO_ROUTES.studioEditVideoLesson(lesson.id);
          openDocument(
            polled.isFallback && source?.kind === IMPORT_SOURCES.LINK
              ? `${editor}?${new URLSearchParams({ [ASKED_LANGUAGE_QUERY]: source.language })}`
              : editor,
          );
        },
        onError: (error) => {
          cancel();
          showToast({ body: errorText(error), tone: TOAST_TONES.ERROR });
        },
      },
    );
  }

  // The captions arrive from polling, not from a click, so the lesson is made when they do; once each.
  const saveRef = useLatest(save);
  const savedFor = useRef<string | undefined>(undefined);
  const isReady = source !== null && transcript?.status === STATUS.READY;
  useEffect(() => {
    if (!isReady || !transcript || savedFor.current === transcript.id) return;
    savedFor.current = transcript.id;
    saveRef.current(lessonFromTranscript(transcript, locale));
  }, [isReady, transcript, locale, saveRef]);

  const failure: ImportFailure | undefined =
    request.isError || polled.isError
      ? { reason: LOOKUP_FAILURES.SERVICE, languages: [] }
      : transcript?.status === STATUS.FAILED
        ? { reason: lookupFailureOf(transcript), languages: transcript.availableLanguages }
        : undefined;
  const isWorking = (source !== null && !failure) || create.isPending || create.isSuccess;
  const step = !transcript
    ? IMPORT_STEPS.FIND
    : transcript.status === STATUS.PENDING
      ? IMPORT_STEPS.CAPTIONS
      : IMPORT_STEPS.SPLIT;

  return (
    <NewLessonFrame>
      {source && isWorking ? (
        <ImportProgress
          source={source}
          step={step}
          facts={
            transcript?.video?.title
              ? { title: transcript.video.title, channel: transcript.video.channelName ?? "" }
              : undefined
          }
          note={t("stayNote")}
          onCancel={cancel}
        />
      ) : (
        <AddVideoPanel
          failed={source && failure ? { source, failure } : null}
          takesVideoFiles={false}
          onStart={start}
          onReady={(draft) => {
            if (!isWorking) save({ ...draft, isStored: true });
          }}
        />
      )}
      <DraftShelf drafts={(drafts.data?.pages[0]?.items ?? []).map(toLessonCard)} />
    </NewLessonFrame>
  );
}
