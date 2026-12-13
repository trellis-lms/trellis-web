import { formatDateTime } from "@/shared/lib/format";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Link } from "@/i18n/navigation";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { CONTENT_LANGUAGES, type ContentLanguage } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { RecentVideoEntry } from "../shared/recentVideos";
import { VideoThumbnail } from "./VideoThumbnail";

const PERCENT = 100;

export type RecentVideoTileProps = { entry: RecentVideoEntry };

function knownLanguage(code: string): ContentLanguage | undefined {
  return Object.values(CONTENT_LANGUAGES).find((language) => language === code);
}

/** One recent video: thumbnail, title, channel, study language and how many sentences were shadowed. */
export function RecentVideoTile({ entry }: RecentVideoTileProps) {
  const t = useTranslations("videoStudy");
  const locale = useLocale();
  const language = knownLanguage(entry.language);
  const progress =
    entry.sentenceCount > 0 ? Math.round((entry.shadowedCount / entry.sentenceCount) * PERCENT) : 0;

  return (
    <li>
      <Link
        href={VIDEO_STUDY_ROUTES.study(entry.videoId, {
          transcript: entry.transcriptId,
          track: entry.trackId,
        })}
        className="group flex h-full flex-col gap-4 rounded-card border border-border bg-surface p-3 transition-colors duration-fast ease-standard hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <VideoThumbnail videoId={entry.videoId} durationSeconds={entry.durationSeconds} />
        <div className="flex min-w-0 flex-1 flex-col gap-3 px-1 pb-1">
          <div className="flex flex-col gap-1">
            <h3 className="line-clamp-2 text-base font-semibold text-fg group-hover:text-fg-brand">
              {entry.title}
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
                {t("recent.shadowed", { done: entry.shadowedCount, total: entry.sentenceCount })}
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
