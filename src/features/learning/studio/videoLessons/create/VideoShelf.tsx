"use client";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import type { LibraryVideo } from "@/entities/instructor/videoLessons/videoLessons.lookup";
import type { LessonCardItem } from "@/entities/instructor/videoLessons/videoLessons.list";
import { VideoThumbnail } from "@/features/learning/learner/video/components/VideoThumbnail";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime, formatLanguage } from "@/shared/lib/format";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { PANEL_CLASS } from "../detail/videoLessonDetail.constants";

export type DraftItem = Pick<
  LessonCardItem,
  "id" | "videoId" | "title" | "durationSeconds" | "language" | "sentenceCount" | "wordCount" | "updatedAt"
>;

type Props = {
  videos: readonly LibraryVideo[];
  drafts: readonly DraftItem[];
  isBusy: boolean;
  onPick: (video: LibraryVideo) => void;
};

const ROW_CLASS =
  "group flex w-full min-w-0 items-center gap-4 px-4 py-3 text-left transition-colors duration-fast hover:bg-surface-hover disabled:opacity-60";
const THUMBNAIL_CLASS = "w-28 shrink-0 sm:w-32";

/** Ways in that need no waiting: videos with captions already here, and lessons not finished yet. */
export function VideoShelf({ videos, drafts, isBusy, onPick }: Props) {
  const t = useTranslations("videoLessons.create"),
    locale = useLocale() as Locale;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className={PANEL_CLASS} aria-labelledby="library-videos">
        <header className="border-b border-border px-4 py-3">
          <h2 id="library-videos" className="font-semibold">
            {t("libraryTitle")}
          </h2>
          <p className="mt-1 text-sm text-fg-muted">{t("libraryNote")}</p>
        </header>
        <ul className="divide-y divide-border">
          {videos.map((video) => {
            const { source } = video.view;
            return (
              <li key={`${source.videoId}-${video.language}`}>
                <button type="button" className={ROW_CLASS} disabled={isBusy} onClick={() => onPick(video)}>
                  <VideoThumbnail
                    videoId={source.videoId}
                    durationSeconds={source.durationSeconds}
                    className={THUMBNAIL_CLASS}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-semibold break-words">{source.title}</span>
                    <span className="mt-1 block text-xs text-fg-muted">
                      {[
                        source.channel,
                        formatLanguage(video.language, locale),
                        t("sentenceCount", { count: video.sentences }),
                      ].join(" · ")}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <DraftShelf drafts={drafts} />
    </div>
  );
}

/** Lessons not finished yet, to go on with. */
export function DraftShelf({ drafts }: { drafts: readonly DraftItem[] }) {
  const t = useTranslations("videoLessons.create"),
    locale = useLocale() as Locale,
    { onLinkClick } = useOpenDocument();
  if (!drafts.length) return null;
  return (
    <section className={PANEL_CLASS} aria-labelledby="lesson-drafts">
      <h2 id="lesson-drafts" className="border-b border-border px-4 py-3 font-semibold">
        {t("draftsTitle")}
      </h2>
      <ul className="divide-y divide-border">
        {drafts.map((lesson) => (
          <li key={lesson.id}>
            <Link
              href={STUDIO_ROUTES.studioEditVideoLesson(lesson.id)}
              onClick={onLinkClick(STUDIO_ROUTES.studioEditVideoLesson(lesson.id))}
              className={ROW_CLASS}
            >
              <VideoThumbnail
                videoId={lesson.videoId}
                durationSeconds={lesson.durationSeconds}
                className={THUMBNAIL_CLASS}
              />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-semibold break-words">
                  {lesson.title || t("untitled")}
                </span>
                <span className="mt-1 block text-xs text-fg-muted">
                  {[
                    formatLanguage(lesson.language, locale),
                    t("keyCount", { count: lesson.sentenceCount }),
                    t("wordCount", { count: lesson.wordCount }),
                  ].join(" · ")}
                </span>
                {lesson.updatedAt ? (
                  <span className="mt-0.5 block text-xs text-fg-muted">
                    {t("editedAt", { at: formatDateTime(lesson.updatedAt, locale) })}
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
