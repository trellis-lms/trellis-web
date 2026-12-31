"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Pagination } from "@astryxdesign/core/Pagination";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PUBLIC_LIBRARY_PAGE_SIZE } from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import {
  usePublicVideoSections,
  usePublicVideos,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.queries";
import { PublicVideoCard } from "@/features/learning/shared/publicVideos/PublicVideoCard";
import { usePublicVideoFilters } from "@/features/learning/shared/publicVideos/usePublicVideoFilters";
import { VideoCardSkeleton } from "@/features/learning/shared/video/VideoCard";
import { getApiErrorMessage } from "@/shared/api/errors";
import { FIRST_PAGE, FIRST_URL_PAGE } from "@/shared/constants/pagination";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Play, Search } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { VIDEO_AREA_VIEWS, VideoAreaSwitch } from "../components/VideoAreaSwitch";
import { LibraryFilters } from "./LibraryFilters";
import { TopicSections } from "./TopicSections";

const SKELETON_CARDS = 8;
const GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

/**
 * The library of videos other people already brought in: by topic at first, and as numbered pages
 * once something is searched or filtered.
 */
export function PublicVideosPage() {
  const t = useTranslations("publicVideos"),
    tRoot = useTranslations();
  const filters = usePublicVideoFilters();
  const top = useRef<HTMLDivElement>(null);
  const overview = usePublicVideoSections(filters.query.sort);
  // Videos not sorted into a topic yet would otherwise leave the library looking empty.
  const hasNoTopics = Boolean(overview.data?.total) && !overview.data?.sections.length;
  const isGrid = filters.isFiltered || (filters.query.page ?? FIRST_PAGE) > FIRST_PAGE || hasNoTopics;
  const videos = usePublicVideos({ ...filters.query, size: PUBLIC_LIBRARY_PAGE_SIZE }, isGrid);
  const source = isGrid ? videos : overview;
  const data = videos.data;

  const setPage = (page: number) => {
    filters.setPage(page);
    top.current?.scrollIntoView({ block: "start" });
  };

  let body;
  if (source.isError)
    body = (
      <ErrorState
        title={t("loadFailed")}
        description={getApiErrorMessage(source.error, tRoot)}
        retryLabel={t("retry")}
        onRetry={() => void source.refetch()}
      />
    );
  else if (!source.data) body = <Loading />;
  else if (!source.data.total)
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
  else if (!isGrid)
    body = <TopicSections sections={overview.data?.sections ?? []} sort={filters.query.sort} />;
  else if (!data?.items.length)
    body = (
      <EmptyState
        title={t("pageGoneTitle")}
        description={t("pageGoneNote")}
        actions={<Button variant="secondary" label={t("firstPage")} onClick={() => setPage(FIRST_PAGE)} />}
      />
    );
  else
    body = (
      <div className="flex min-w-0 flex-col gap-4">
        <p role="status" className="text-sm text-fg-muted">
          {t("videoCount", { count: data.total })}
        </p>
        <ul aria-busy={videos.isPlaceholderData || undefined} className={GRID}>
          {data.items.map((video) => (
            <li key={video.videoId} className="min-w-0">
              <PublicVideoCard video={video} />
            </li>
          ))}
        </ul>
        {data.total > data.size ? (
          <Pagination
            size="sm"
            label={t("pagination")}
            page={data.page + FIRST_URL_PAGE}
            pageSize={data.size}
            totalItems={data.total}
            onChange={(next) => setPage(next - FIRST_URL_PAGE)}
          />
        ) : null}
      </div>
    );

  return (
    <PageShell>
      <div ref={top} className="flex min-w-0 flex-col gap-5">
        <VideoAreaSwitch current={VIDEO_AREA_VIEWS.PUBLIC} />
        <header className="flex min-w-0 flex-col gap-3 rounded-card bg-info-subtle p-6 md:p-8">
          <h1 className="text-2xl font-semibold text-fg">{t("title")}</h1>
          <div className="max-w-xl min-w-0">
            <TextInput
              type="search"
              label={t("search")}
              isLabelHidden
              placeholder={t("search")}
              startIcon={Search}
              value={filters.search}
              onChange={filters.setSearch}
              autoComplete="off"
              width="100%"
            />
          </div>
        </header>
        <LibraryFilters filters={filters} facets={source.data?.facets} total={source.data?.total} />
        {body}
      </div>
    </PageShell>
  );
}

function Loading() {
  const t = useTranslations("publicVideos");
  return (
    <div role="status" aria-label={t("loading")} className={GRID}>
      {Array.from({ length: SKELETON_CARDS }, (_, index) => (
        <VideoCardSkeleton key={index} />
      ))}
    </div>
  );
}
