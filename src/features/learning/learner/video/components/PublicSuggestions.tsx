"use client";

import { useTranslations } from "next-intl";
import { PUBLIC_VIDEO_ROW_SIZE } from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import { usePublicVideos } from "@/entities/learning/videoStudy/publicVideos/publicVideos.queries";
import { PublicVideoCard } from "@/features/learning/shared/publicVideos/PublicVideoCard";
import { Link } from "@/i18n/navigation";
import { FIRST_PAGE } from "@/shared/constants/pagination";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";

/**
 * A few videos other people already opened, for somebody with none yet. An extra: it draws nothing
 * while loading, on failure or when there is none.
 */
export function PublicSuggestions() {
  const t = useTranslations("publicVideos.suggestions");
  const videos = usePublicVideos({ page: FIRST_PAGE, size: PUBLIC_VIDEO_ROW_SIZE }).data?.items;
  if (!videos?.length) return null;
  return (
    <section aria-labelledby="video-suggestions-heading" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="video-suggestions-heading" className="text-2xl font-semibold text-fg md:text-3xl">
          {t("title")}
        </h2>
        <Link
          href={VIDEO_STUDY_ROUTES.publicList}
          className="text-sm font-medium text-fg-brand hover:underline"
        >
          {t("action")}
        </Link>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {videos.map((video) => (
          <li key={video.videoId} className="min-w-0">
            <PublicVideoCard video={video} />
          </li>
        ))}
      </ul>
    </section>
  );
}
