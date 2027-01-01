"use client";

import { useTranslations } from "next-intl";
import {
  PUBLIC_SUGGESTION_POOL_SIZE,
  PUBLIC_VIDEO_ROW_SIZE,
  PUBLIC_VIDEO_SORTS,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import { useOpenedVideoIds } from "@/entities/learning/videoStudy/library/videoLibrary.queries";
import { usePublicVideos } from "@/entities/learning/videoStudy/publicVideos/publicVideos.queries";
import { PublicVideoRow } from "@/features/learning/shared/publicVideos/PublicVideoRow";
import { Link } from "@/i18n/navigation";
import { FIRST_PAGE } from "@/shared/constants/pagination";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";

/**
 * The most studied public videos the learner has not opened. An extra: it draws nothing while
 * loading, on failure or when there is none left. The largest page of candidates is read, so a learner
 * who already opened the popular ones still gets the next. `listedIds` are videos the page already shows.
 */
export function FromLibrary({ listedIds }: { listedIds: ReadonlySet<string> }) {
  const t = useTranslations("publicVideos.suggestions");
  const page = usePublicVideos({
    page: FIRST_PAGE,
    size: PUBLIC_SUGGESTION_POOL_SIZE,
    sort: PUBLIC_VIDEO_SORTS.POPULAR,
  }).data;
  const opened = useOpenedVideoIds().data;
  if (!opened) return null;
  const ownIds = new Set([...opened, ...listedIds]);
  const videos = (page?.items ?? [])
    .filter((video) => !ownIds.has(video.videoId))
    .slice(0, PUBLIC_VIDEO_ROW_SIZE);
  if (!videos.length) return null;
  return (
    <section aria-labelledby="video-from-library-heading" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="video-from-library-heading" className="text-2xl font-semibold text-fg md:text-3xl">
          {t("title")}
        </h2>
        <Link
          href={VIDEO_STUDY_ROUTES.publicList}
          className="text-sm font-medium text-fg-brand hover:underline"
        >
          {t("action")}
        </Link>
      </div>
      <PublicVideoRow videos={videos} />
    </section>
  );
}
