"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { PUBLIC_VIDEO_CAPTIONS } from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import type { PublicVideo } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import { formatClock } from "@/features/learning/shared/learning.format";
import { usePublicVideoLabels } from "./usePublicVideoLabels";

/**
 * Title, channel, then one small line of figures and the video's labels. A row with a thumbnail
 * already shows the length on the picture.
 */
export function PublicVideoFacts({ video, hasLength = true }: { video: PublicVideo; hasLength?: boolean }) {
  const t = useTranslations("publicVideos"),
    labels = usePublicVideoLabels();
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
          variant={video.captionKind === PUBLIC_VIDEO_CAPTIONS.MANUAL ? "success" : "warning"}
          label={labels.captions(video.captionKind)}
        />
        {labels.groups(video).map((group) => (
          <Badge key={group} variant="neutral" label={group} />
        ))}
      </span>
    </span>
  );
}
