"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useFeatureFlag } from "@/entities/appConfig/appConfig.queries";
import type { PublicVideo } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import { usePublicVideos } from "@/entities/learning/videoStudy/publicVideos/publicVideos.queries";
import { PublicVideoFacts } from "@/features/learning/shared/publicVideos/PublicVideoFacts";
import { PublicVideoFilterBar } from "@/features/learning/shared/publicVideos/PublicVideoFilterBar";
import { usePublicVideoFilters } from "@/features/learning/shared/publicVideos/usePublicVideoFilters";
import { Link } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { FIRST_PAGE, FIRST_URL_PAGE } from "@/shared/constants/pagination";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Play, VideoOff } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { VIDEO_AREA_VIEWS, VideoAreaSwitch } from "../components/VideoAreaSwitch";
import { VideoThumbnail } from "../components/VideoThumbnail";

const SKELETON_ROWS = 4;

/** Videos other people already brought in: grouped by spoken language, most kept first. */
export function PublicVideosPage() {
  const t = useTranslations("publicVideos"),
    tStudy = useTranslations("videoStudy"),
    tRoot = useTranslations();
  const isEnabled = useFeatureFlag("videoStudy");
  const filters = usePublicVideoFilters();
  const videos = usePublicVideos(filters.query);

  if (!isEnabled)
    return (
      <EmptyState
        headingLevel={1}
        icon={<Icon icon={VideoOff} size="lg" />}
        title={tStudy("disabled.title")}
        description={tStudy("disabled.description")}
      />
    );

  const data = videos.data;
  let body;
  if (videos.isError)
    body = (
      <ErrorState
        title={t("loadFailed")}
        description={getApiErrorMessage(videos.error, tRoot)}
        retryLabel={t("retry")}
        onRetry={() => void videos.refetch()}
      />
    );
  else if (!data) body = <Loading />;
  else if (!data.total)
    body = filters.isFiltered ? (
      <EmptyState
        title={t("noMatchTitle")}
        description={t("noMatchNote")}
        actions={<Button variant="secondary" label={t("clearFilters")} onClick={filters.clear} />}
      />
    ) : (
      <EmptyState
        icon={<Icon icon={Play} size="lg" />}
        title={t("emptyTitle")}
        description={t("emptyNote")}
        actions={<Button variant="primary" label={t("emptyAction")} href={VIDEO_STUDY_ROUTES.library} />}
      />
    );
  else if (!data.items.length)
    body = (
      <EmptyState
        title={t("pageGoneTitle")}
        description={t("pageGoneNote")}
        actions={
          <Button variant="secondary" label={t("firstPage")} onClick={() => filters.setPage(FIRST_PAGE)} />
        }
      />
    );
  else
    body = (
      <div className="flex min-w-0 flex-col gap-4">
        <ul
          aria-busy={videos.isPlaceholderData || undefined}
          className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface"
        >
          {data.items.map((video) => (
            <Row key={video.videoId} video={video} />
          ))}
        </ul>
        {data.total > data.size ? (
          <Pagination
            size="sm"
            label={t("pagination")}
            page={data.page + FIRST_URL_PAGE}
            pageSize={data.size}
            totalItems={data.total}
            onChange={(next) => filters.setPage(next - FIRST_URL_PAGE)}
          />
        ) : null}
      </div>
    );

  return (
    <PageShell title={t("title")} description={t("description")}>
      <div className="flex min-w-0 flex-col gap-5">
        <VideoAreaSwitch current={VIDEO_AREA_VIEWS.PUBLIC} />
        <PublicVideoFilterBar filters={filters} facets={data?.facets} hasGroupFilters />
        {body}
      </div>
    </PageShell>
  );
}

/** Opens the stored transcript, so no caption provider is asked again. */
function Row({ video }: { video: PublicVideo }) {
  return (
    <li>
      <Link
        href={VIDEO_STUDY_ROUTES.study(video.videoId, { transcript: video.transcriptId })}
        className="group grid min-w-0 gap-3 p-3 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center"
      >
        <VideoThumbnail videoId={video.videoId} durationSeconds={video.durationSeconds} />
        <PublicVideoFacts video={video} hasLength={false} />
      </Link>
    </li>
  );
}

function Loading() {
  const t = useTranslations("publicVideos");
  return (
    <div role="status" aria-label={t("loading")} className="flex flex-col gap-3">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} className="h-28 w-full rounded-card" />
      ))}
    </div>
  );
}
