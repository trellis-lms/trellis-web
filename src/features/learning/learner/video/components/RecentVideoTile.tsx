import { formatDateTime } from "@/shared/lib/format";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Button } from "@astryxdesign/core/Button";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { CONTENT_LANGUAGES, type ContentLanguage } from "@/entities/learning/videoStudy/videoStudy.constants";
import { X } from "@/ui/icons/lucide";
import { formatMs } from "../shared/video.format";
import { VideoCard } from "@/features/learning/shared/video/VideoCard";

const PERCENT = 100;
const MS_PER_SECOND = 1000;

/** What the library shows of a video: a saved one, or a sample (no open time, nothing to remove). */
export type RecentVideoEntry = {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
  /** Backend transcript to reopen; absent for samples. */
  transcriptId: string | undefined;
  language: string;
  /** Empty for a sample, which was never opened. */
  openedAt: string;
  resumePositionMs: number;
};

export type RecentVideoTileProps = {
  entry: RecentVideoEntry;
  /** Only saved videos can be removed; a sample has no handler. */
  onRemove?: (videoId: string) => void;
};

function knownLanguage(code: string): ContentLanguage | undefined {
  return Object.values(CONTENT_LANGUAGES).find((language) => language === code);
}

/** The share of the video the learner has watched, from where they stopped. */
export function resumeProgress(entry: RecentVideoEntry): number {
  if (entry.durationSeconds <= 0) return 0;
  const share = entry.resumePositionMs / (entry.durationSeconds * MS_PER_SECOND);
  return Math.min(PERCENT, Math.round(share * PERCENT));
}

/** One recent video: thumbnail, title, channel, study language and how far the learner got. */
export function RecentVideoTile({ entry, onRemove }: RecentVideoTileProps) {
  const t = useTranslations("videoStudy");
  const locale = useLocale();
  const language = knownLanguage(entry.language);
  const progress = resumeProgress(entry);

  const title = entry.title || t("untitled");
  return (
    <li className="min-w-0">
      <VideoCard
        href={VIDEO_STUDY_ROUTES.study(entry.videoId, { transcript: entry.transcriptId })}
        videoId={entry.videoId}
        durationSeconds={entry.durationSeconds}
        title={title}
        channel={entry.channel}
        badge={language && language !== CONTENT_LANGUAGES.UNKNOWN ? t(`languages.${language}`) : undefined}
        stats={
          Number.isFinite(Date.parse(entry.openedAt)) ? (
            <time dateTime={entry.openedAt}>
              {t("recent.openedAt", { date: formatDateTime(entry.openedAt, locale) })}
            </time>
          ) : null
        }
        action={
          onRemove ? (
            <Button
              isIconOnly
              className="absolute top-2 right-2 bg-surface"
              label={t("recent.remove", { title })}
              icon={<Icon icon={X} size="sm" />}
              variant="secondary"
              size="sm"
              onClick={() => onRemove(entry.videoId)}
            />
          ) : null
        }
      >
        <span className="mt-auto flex flex-col gap-1.5 pt-2">
          <span className="flex items-center justify-between gap-2 text-xs">
            <span className="text-fg-subtle">
              {entry.resumePositionMs > 0
                ? t("recent.stoppedAt", { time: formatMs(entry.resumePositionMs) })
                : t("recent.notStarted")}
            </span>
            <span className="font-semibold text-fg">{t("recent.percent", { percent: progress })}</span>
          </span>
          <ProgressBar label={t("recent.progressLabel")} isLabelHidden value={progress} />
        </span>
      </VideoCard>
    </li>
  );
}
