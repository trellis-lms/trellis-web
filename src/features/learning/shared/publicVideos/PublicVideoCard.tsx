"use client";

import { useTranslations } from "next-intl";
import type { PublicVideo } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import { TRACK_KINDS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { trackKindOf } from "@/entities/learning/videoStudy/videoStudy.mapping";
import { VideoCard } from "@/features/learning/shared/video/VideoCard";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { usePublicVideoLabels } from "./usePublicVideoLabels";

/** Opens the stored transcript, so no caption provider is asked again. */
export function PublicVideoCard({ video }: { video: PublicVideo }) {
  const t = useTranslations("publicVideos"),
    labels = usePublicVideoLabels();
  const isKnownCaptions = trackKindOf(video.captionKind, video.captionKindKnown) !== TRACK_KINDS.UNKNOWN;
  const stats = [
    video.learners > 0 ? t("learners", { count: video.learners }) : undefined,
    video.level,
    isKnownCaptions ? labels.captions(video.captionKind) : undefined,
  ].filter(Boolean);
  return (
    <VideoCard
      href={VIDEO_STUDY_ROUTES.study(video.videoId, { transcript: video.transcriptId })}
      videoId={video.videoId}
      durationSeconds={video.durationSeconds}
      title={video.title}
      channel={video.channelName}
      badge={video.spokenLanguage ? labels.language(video.spokenLanguage) : undefined}
      stats={stats.join(" · ")}
    />
  );
}
