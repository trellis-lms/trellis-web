"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import type { PublicVideo } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import { TRACK_KINDS, type TrackKind } from "@/entities/learning/videoStudy/videoStudy.constants";
import { trackKindOf } from "@/entities/learning/videoStudy/videoStudy.mapping";
import { formatClock } from "@/features/learning/shared/learning.format";
import { usePublicVideoLabels } from "./usePublicVideoLabels";

const CAPTION_BADGES: Partial<Record<TrackKind, "success" | "warning">> = {
  [TRACK_KINDS.MANUAL]: "success",
  [TRACK_KINDS.GENERATED]: "warning",
};

/**
 * Title, channel, then one small line of figures and the video's labels. A row with a thumbnail
 * already shows the length on the picture.
 */
export function PublicVideoFacts({ video, hasLength = true }: { video: PublicVideo; hasLength?: boolean }) {
  const t = useTranslations("publicVideos"),
    labels = usePublicVideoLabels();
  const captionKind = trackKindOf(video.captionKind, video.captionKindKnown);
  const figures = [
    video.channelName,
    !hasLength || video.durationSeconds === undefined ? undefined : formatClock(video.durationSeconds),
    t("learners", { count: video.learners }),
  ].filter(Boolean);
  return (
    <span className="flex min-w-0 flex-col gap-1.5">
      <span className="font-semibold break-words text-fg">{video.title}</span>
      <span className="text-xs break-words text-fg-muted">{figures.join(" · ")}</span>
      <span className="flex flex-wrap gap-1.5">
        {video.spokenLanguage ? <Badge variant="info" label={labels.language(video.spokenLanguage)} /> : null}
        <Badge
          variant={CAPTION_BADGES[captionKind] ?? "neutral"}
          label={
            captionKind === TRACK_KINDS.UNKNOWN
              ? labels.unknownCaptions()
              : labels.captions(video.captionKind)
          }
        />
        {labels.groups(video).map((group) => (
          <Badge key={group} variant="neutral" label={group} />
        ))}
      </span>
    </span>
  );
}
