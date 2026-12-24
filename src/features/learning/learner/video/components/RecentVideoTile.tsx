import { formatDateTime } from "@/shared/lib/format";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { Button } from "@astryxdesign/core/Button";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Link } from "@/i18n/navigation";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { CONTENT_LANGUAGES, type ContentLanguage } from "@/entities/learning/videoStudy/videoStudy.constants";
import { X } from "@/ui/icons/lucide";
import { formatMs } from "../shared/video.format";
import { VideoThumbnail } from "./VideoThumbnail";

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

  return (
    <li className="relative">
      <Link
        href={VIDEO_STUDY_ROUTES.study(entry.videoId, { transcript: entry.transcriptId })}
        className="group flex h-full flex-col gap-4 rounded-card border border-border bg-surface p-3 transition-colors duration-fast ease-standard hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <VideoThumbnail videoId={entry.videoId} durationSeconds={entry.durationSeconds} />
        <div className="flex min-w-0 flex-1 flex-col gap-3 px-1 pb-1">
          <div className="flex flex-col gap-1">
            <h3 className="line-clamp-2 text-base font-semibold text-fg group-hover:text-fg-brand">
              {entry.title || t("untitled")}
            </h3>
            <p className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
              {entry.channel ? <span>{entry.channel}</span> : null}
              {language && language !== CONTENT_LANGUAGES.UNKNOWN ? (
                <Badge variant="neutral" label={t(`languages.${language}`)} />
              ) : null}
            </p>
            {Number.isFinite(Date.parse(entry.openedAt)) ? (
              <time dateTime={entry.openedAt} className="text-xs text-fg-subtle">
                {t("recent.openedAt", { date: formatDateTime(entry.openedAt, locale) })}
              </time>
            ) : null}
          </div>
          <div className="mt-auto flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-fg-subtle">
                {entry.resumePositionMs > 0
                  ? t("recent.stoppedAt", { time: formatMs(entry.resumePositionMs) })
                  : t("recent.notStarted")}
              </span>
              <span className="font-semibold text-fg">{t("recent.percent", { percent: progress })}</span>
            </div>
            <ProgressBar label={t("recent.progressLabel")} isLabelHidden value={progress} />
          </div>
        </div>
      </Link>
      {onRemove ? (
        <Button
          isIconOnly
          className="absolute top-5 right-5"
          label={t("recent.remove", { title: entry.title || t("untitled") })}
          icon={<Icon icon={X} size="sm" />}
          variant="secondary"
          size="sm"
          onClick={() => onRemove(entry.videoId)}
        />
      ) : null}
    </li>
  );
}
