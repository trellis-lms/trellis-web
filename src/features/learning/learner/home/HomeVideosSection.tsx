"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import type { LearnerHomeVideo, LearnerHomeVideos } from "@/entities/learning/home/home.types";
import { HomeBlockNote } from "@/features/learning/shared/home/HomeBlockNote";
import { Link } from "@/i18n/navigation";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { formatClock } from "@/shared/lib/format";
import { Clapperboard } from "@/ui/icons/lucide";

const MS_PER_SECOND = 1000;

/** The video left part way, then the others opened lately; each opens where it was left. */
export function HomeVideosSection({
  videos,
  onRetry,
}: {
  videos: LearnerHomeVideos | undefined;
  onRetry: () => void;
}) {
  const t = useTranslations("learnerClasses.home");
  const all = videos ? [videos.continueWatching, ...videos.recent] : [];
  const listed = all.filter((video): video is LearnerHomeVideo => Boolean(video));
  return (
    <section className="min-w-0 space-y-3">
      <span className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-semibold">{t("videosTitle")}</h2>
        <Button size="sm" variant="ghost" label={t("seeVideos")} href={VIDEO_STUDY_ROUTES.library} />
      </span>
      {!videos ? (
        <HomeBlockNote onRetry={onRetry} />
      ) : listed.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {listed.map((video) => (
            <VideoRow
              key={video.videoId}
              video={video}
              isContinued={video.videoId === videos.continueWatching?.videoId}
            />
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

function VideoRow({ video, isContinued }: { video: LearnerHomeVideo; isContinued: boolean }) {
  const t = useTranslations("learnerClasses.home"),
    { onLinkClick } = useOpenDocument();
  const resumeSeconds = Math.floor((video.resumePositionMs ?? 0) / MS_PER_SECOND);
  const href = VIDEO_STUDY_ROUTES.study(video.videoId, {
    transcript: video.transcriptId,
    startSeconds: resumeSeconds || undefined,
  });
  const duration = video.durationSeconds ?? 0;
  return (
    <li>
      <Link
        href={href}
        onClick={onLinkClick(href)}
        className="flex min-w-0 items-center gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover"
      >
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-control bg-tint-rose"
        >
          <Icon icon={Clapperboard} size="sm" />
        </span>
        <span className="min-w-0 flex-1 space-y-1">
          {isContinued ? (
            <span className="block text-xs font-medium text-fg-brand">{t("continueWatching")}</span>
          ) : null}
          <span className="block font-semibold break-words">
            {/* A video opened before its title was known is stored under its id, which is not shown. */}
            {video.title === video.videoId ? t("videosTitle") : video.title}
          </span>
          <span className="block text-xs break-words text-fg-muted">
            {[video.channelName, duration ? `${formatClock(resumeSeconds)} / ${formatClock(duration)}` : ""]
              .filter(Boolean)
              .join(" · ")}
          </span>
          {duration && resumeSeconds ? (
            <ProgressBar
              label={t("continueWatching")}
              isLabelHidden
              value={Math.min(resumeSeconds, duration)}
              max={duration}
            />
          ) : null}
        </span>
      </Link>
    </li>
  );
}
