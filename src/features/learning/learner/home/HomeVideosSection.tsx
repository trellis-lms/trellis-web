"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import type { LearnerHomeVideo, LearnerHomeVideos } from "@/entities/learning/home/home.types";
import { HomeBlockNote } from "@/features/learning/shared/home/HomeBlockNote";
import { VideoCard } from "@/features/learning/shared/video/VideoCard";
import { VideoThumbnail } from "@/features/learning/shared/video/VideoThumbnail";
import { Link } from "@/i18n/navigation";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { formatClock } from "@/shared/lib/format";
import { Play } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const MS_PER_SECOND = 1000;

/** The video left part way, first in a grid with the others opened lately; each opens where it was left. */
export function HomeVideosSection({
  videos,
  onRetry,
}: {
  videos: LearnerHomeVideos | undefined;
  onRetry: () => void;
}) {
  const t = useTranslations("learnerClasses.home");
  const continued = videos?.continueWatching;
  const recent: LearnerHomeVideo[] = videos?.recent.filter((v) => v.videoId !== continued?.videoId) ?? [];
  return (
    <section className="@container min-w-0 space-y-3">
      <span className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-semibold">{t("videosTitle")}</h2>
        <Button size="sm" variant="ghost" label={t("seeVideos")} href={VIDEO_STUDY_ROUTES.library} />
      </span>
      {!videos ? (
        <HomeBlockNote onRetry={onRetry} />
      ) : continued || recent.length ? (
        <ul className="grid grid-cols-1 gap-3 @md:grid-cols-2 @xl:grid-cols-3 @3xl:grid-cols-4">
          {continued ? <ContinueCard video={continued} isAlone={!recent.length} /> : null}
          {recent.map((video) => (
            <RecentCard key={video.videoId} video={video} />
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-border bg-surface p-5 text-sm text-fg-muted">
          {t("videosEmpty")}
        </p>
      )}
    </section>
  );
}

function useHomeVideo(video: LearnerHomeVideo) {
  const t = useTranslations("learnerClasses.home"),
    { onLinkClick } = useOpenDocument();
  const resumeSeconds = Math.floor((video.resumePositionMs ?? 0) / MS_PER_SECOND);
  const href = VIDEO_STUDY_ROUTES.study(video.videoId, {
    transcript: video.transcriptId,
    startSeconds: resumeSeconds || undefined,
  });
  const duration = video.durationSeconds;
  return {
    href,
    onClick: onLinkClick(href),
    // A video opened before its title was known is stored under its id, which is not shown.
    title: video.title === video.videoId ? t("videosTitle") : video.title,
    position:
      resumeSeconds && duration
        ? t("videoPosition", { position: formatClock(resumeSeconds), duration: formatClock(duration) })
        : undefined,
    progress:
      resumeSeconds && duration ? (
        <span className="block">
          <ProgressBar
            label={t("videoWatched")}
            isLabelHidden
            value={Math.min(resumeSeconds, duration)}
            max={duration}
          />
        </span>
      ) : null,
  };
}

/** Takes two columns of the grid, and the whole row when there is nothing to put beside it. */
function ContinueCard({ video, isAlone }: { video: LearnerHomeVideo; isAlone: boolean }) {
  const t = useTranslations("learnerClasses.home");
  const { href, onClick, title, position, progress } = useHomeVideo(video);
  return (
    <li className={cn("min-w-0 @md:col-span-full", !isAlone && "@xl:col-span-2")}>
      <div
        className={cn(
          "group relative grid h-full min-w-0 overflow-hidden rounded-card border border-border bg-surface transition-colors duration-fast hover:bg-surface-hover @md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
          isAlone ? "@xl:grid-cols-[20rem_minmax(0,1fr)]" : "@xl:grid-cols-2",
        )}
      >
        {/* The picture starts at 16:9 and grows to the row's height, cropping instead of leaving a gap. */}
        <div className="flex min-w-0 flex-col">
          <VideoThumbnail
            videoId={video.videoId}
            durationSeconds={video.durationSeconds}
            className="grow rounded-none"
          />
          {progress}
        </div>
        <div className="flex min-w-0 flex-col items-start justify-center gap-1 px-4 py-2">
          <span className="text-xs font-medium text-fg-brand">{t("continueWatching")}</span>
          {/* The title's link covers the whole card; the button sits beside it, never inside. */}
          <Link
            href={href}
            onClick={onClick}
            className="line-clamp-2 text-base font-semibold break-words text-fg after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
          >
            {title}
          </Link>
          {video.channelName ? (
            <span className="max-w-full truncate text-sm text-fg-muted">{video.channelName}</span>
          ) : null}
          {position ? <span className="text-sm text-fg-muted">{position}</span> : null}
          <span className="relative mt-1">
            <Button
              size="sm"
              variant="primary"
              label={t("continueWatching")}
              icon={<Icon icon={Play} size="sm" />}
              href={href}
              onClick={onClick}
            />
          </span>
        </div>
      </div>
    </li>
  );
}

function RecentCard({ video }: { video: LearnerHomeVideo }) {
  const { href, onClick, title, position, progress } = useHomeVideo(video);
  return (
    <li className="min-w-0">
      <VideoCard
        isRowWhenNarrow
        href={href}
        onClick={onClick}
        videoId={video.videoId}
        durationSeconds={video.durationSeconds}
        title={title}
        channel={video.channelName}
        progress={progress}
        stats={position}
      />
    </li>
  );
}
