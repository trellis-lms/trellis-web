import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Link } from "@/i18n/navigation";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { TRACK_KINDS } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptView } from "@/entities/learning/videoStudy/videoStudy.types";
import { VideoThumbnail } from "./VideoThumbnail";

const PERCENT = 100;

export type RecentVideoTileProps = {
  video: TranscriptView;
  shadowedSegments: number;
};

/** One recent video: thumbnail, title, channel, study language and how many sentences were shadowed. */
export function RecentVideoTile({ video, shadowedSegments }: RecentVideoTileProps) {
  const t = useTranslations("videoStudy");
  const { source } = video;
  const studyTrack = video.tracks.find((track) => track.kind === TRACK_KINDS.MANUAL);
  const total = studyTrack ? (video.segmentsByTrack[studyTrack.id]?.length ?? 0) : 0;
  const progress = total > 0 ? Math.round((shadowedSegments / total) * PERCENT) : 0;

  return (
    <li>
      <Link
        href={VIDEO_STUDY_ROUTES.study(source.videoId)}
        className="group flex h-full flex-col gap-4 rounded-card border border-border bg-surface p-3 transition-colors duration-fast ease-standard hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <VideoThumbnail videoId={source.videoId} durationSeconds={source.durationSeconds} />
        <div className="flex min-w-0 flex-1 flex-col gap-3 px-1 pb-1">
          <div className="flex flex-col gap-1">
            <h3 className="line-clamp-2 text-base font-semibold text-fg group-hover:text-fg-brand">
              {source.title}
            </h3>
            <p className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
              <span>{source.channel}</span>
              {studyTrack ? <Badge variant="neutral" label={t(`languages.${studyTrack.language}`)} /> : null}
            </p>
          </div>
          <div className="mt-auto flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-fg-subtle">
                {t("recent.shadowed", { done: shadowedSegments, total })}
              </span>
              <span className="font-semibold text-fg">{t("recent.percent", { percent: progress })}</span>
            </div>
            <ProgressBar label={t("recent.progressLabel")} isLabelHidden value={progress} />
          </div>
        </div>
      </Link>
    </li>
  );
}
