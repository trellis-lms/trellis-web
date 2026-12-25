"use client";
import { useLocale } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { lessonFromView, libraryVideos } from "@/entities/instructor/videoLessons/videoLessons.lookup";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { VideoShelf, type DraftItem } from "./VideoShelf";

type Props = {
  drafts: readonly DraftItem[];
  isBusy: boolean;
  onReady: (draft: VideoLessonDraft) => void;
};

/** The shelf with its sample videos: apart from the page, as their transcripts are heavy. */
export function LibraryShelf({ drafts, isBusy, onReady }: Props) {
  const locale = useLocale() as Locale;
  return (
    <VideoShelf
      videos={libraryVideos()}
      drafts={drafts}
      isBusy={isBusy}
      onPick={(video) => onReady(lessonFromView(video.view, video.language, locale))}
    />
  );
}
