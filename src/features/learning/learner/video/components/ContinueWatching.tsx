import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { Play } from "@/ui/icons/lucide";
import { formatMs } from "../shared/video.format";
import { resumeProgress, type RecentVideoEntry } from "./RecentVideoTile";
import { VideoThumbnail } from "@/features/learning/shared/video/VideoThumbnail";

export type ContinueWatchingProps = { entry: RecentVideoEntry };

/** The video the learner opened last, with a button that picks up where they stopped. */
export function ContinueWatching({ entry }: ContinueWatchingProps) {
  const t = useTranslations("videoStudy.continueWatching");
  const tStudy = useTranslations("videoStudy");
  const progress = resumeProgress(entry);
  const hasProgress = entry.resumePositionMs > 0;

  return (
    <section
      aria-labelledby="video-continue-heading"
      className="grid gap-5 rounded-card border border-border bg-surface p-4 sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] sm:items-center md:p-5"
    >
      <VideoThumbnail videoId={entry.videoId} durationSeconds={entry.durationSeconds} />
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="video-continue-heading" className="text-sm font-semibold text-fg-brand">
            {t("title")}
          </h2>
          <p className="line-clamp-2 text-xl font-semibold text-fg">{entry.title || tStudy("untitled")}</p>
          {entry.channel ? <p className="text-sm text-fg-muted">{entry.channel}</p> : null}
        </div>
        {hasProgress ? <ProgressBar label={t("progressLabel")} isLabelHidden value={progress} /> : null}
        <div>
          <Button
            variant="primary"
            href={VIDEO_STUDY_ROUTES.study(entry.videoId, { transcript: entry.transcriptId })}
            label={hasProgress ? t("resumeAt", { time: formatMs(entry.resumePositionMs) }) : t("start")}
            icon={<Icon icon={Play} size="sm" />}
          />
        </div>
      </div>
    </section>
  );
}
