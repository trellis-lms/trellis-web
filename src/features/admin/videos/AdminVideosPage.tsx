"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Pagination } from "@astryxdesign/core/Pagination";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import type { HiddenVideo } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import {
  useHiddenVideos,
  usePublicVideos,
  useVideosToReview,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.queries";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { PublicVideoFilterBar } from "@/features/learning/shared/publicVideos/PublicVideoFilterBar";
import { usePublicVideoFilters } from "@/features/learning/shared/publicVideos/usePublicVideoFilters";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { FIRST_PAGE, FIRST_URL_PAGE } from "@/shared/constants/pagination";
import { formatDateTime } from "@/shared/lib/format";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { PageShell } from "@/ui/layout/PageShell";
import { ModeratedVideos, ROW, ROWS } from "./ModeratedVideos";
import { VisibilityDialog, type VisibilityTarget } from "./VisibilityDialog";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { TableSkeleton } from "@/ui/loading/SkeletonShapes";

const VIEWS = { LISTED: "listed", REVIEW: "review", HIDDEN: "hidden" } as const;
type View = (typeof VIEWS)[keyof typeof VIEWS];
const LISTS = { [VIEWS.LISTED]: Listed, [VIEWS.REVIEW]: ToReview, [VIEWS.HIDDEN]: Hidden };

export function AdminVideosPage() {
  return (
    <RequirePermission permission={PERMISSIONS.PUBLIC_VIDEO_MODERATE}>
      <VideosScreen />
    </RequirePermission>
  );
}

function VideosScreen() {
  const t = useTranslations("publicVideos.admin");
  const [view, setView] = useState<View>(VIEWS.LISTED);
  const [target, setTarget] = useState<VisibilityTarget | null>(null);
  const List = LISTS[view];
  return (
    <PageShell title={t("title")} description={t("description")}>
      <div className="flex min-w-0 flex-col gap-5">
        <div role="group" aria-label={t("views")} className="flex flex-wrap gap-2">
          {Object.values(VIEWS).map((value) => (
            <Button
              key={value}
              size="sm"
              variant={value === view ? "primary" : "secondary"}
              aria-pressed={value === view}
              label={t(value)}
              onClick={() => setView(value)}
            />
          ))}
        </div>
        <List onChoose={setTarget} />
      </div>
      {target ? <VisibilityDialog target={target} onClose={() => setTarget(null)} /> : null}
    </PageShell>
  );
}

type ListProps = { onChoose: (target: VisibilityTarget) => void };

function Listed({ onChoose }: ListProps) {
  const t = useTranslations("publicVideos");
  const filters = usePublicVideoFilters();
  const videos = usePublicVideos(filters.query);
  const data = videos.data;
  let body;
  if (videos.isError) body = <Failed error={videos.error} retry={() => void videos.refetch()} />;
  else if (!data) body = <Loading />;
  else if (!data.items.length)
    body = data.total ? (
      <PageGone onFirst={() => filters.setPage(FIRST_PAGE)} />
    ) : (
      <EmptyState
        title={filters.isFiltered ? t("noMatchTitle") : t("admin.emptyListedTitle")}
        description={filters.isFiltered ? t("noMatchNote") : t("admin.emptyListedNote")}
      />
    );
  else
    body = (
      <>
        <ModeratedVideos videos={data.items} onChoose={onChoose} />
        <Pager page={data.page} size={data.size} total={data.total} onChange={filters.setPage} />
      </>
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PublicVideoFilterBar filters={filters} facets={data?.facets} />
      {body}
    </div>
  );
}

function ToReview({ onChoose }: ListProps) {
  const t = useTranslations("publicVideos");
  const [page, setPage] = useState<number>(FIRST_PAGE);
  const videos = useVideosToReview(page);
  const data = videos.data;
  if (videos.isError) return <Failed error={videos.error} retry={() => void videos.refetch()} />;
  if (!data) return <Loading />;
  if (!data.total)
    return <EmptyState title={t("admin.emptyReviewTitle")} description={t("admin.emptyReviewNote")} />;
  if (!data.items.length) return <PageGone onFirst={() => setPage(FIRST_PAGE)} />;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ModeratedVideos videos={data.items} onChoose={onChoose} />
      <Pager page={data.page} size={data.size} total={data.total} onChange={setPage} />
    </div>
  );
}

function Hidden({ onChoose }: ListProps) {
  const t = useTranslations("publicVideos");
  const [page, setPage] = useState<number>(FIRST_PAGE);
  const videos = useHiddenVideos(page);
  const data = videos.data;
  if (videos.isError) return <Failed error={videos.error} retry={() => void videos.refetch()} />;
  if (!data) return <Loading />;
  if (!data.total)
    return <EmptyState title={t("admin.emptyHiddenTitle")} description={t("admin.emptyHiddenNote")} />;
  if (!data.items.length) return <PageGone onFirst={() => setPage(FIRST_PAGE)} />;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ul className={ROWS}>
        {data.items.map((video) => (
          <HiddenRow key={video.videoId} video={video} onChoose={onChoose} />
        ))}
      </ul>
      <Pager page={data.page} size={data.size} total={data.total} onChange={setPage} />
    </div>
  );
}

function HiddenRow({ video, onChoose }: ListProps & { video: HiddenVideo }) {
  const t = useTranslations("publicVideos"),
    locale = useLocale() as Locale;
  const title = video.title ?? t("admin.untitled");
  const figures = [
    video.channelName,
    t("learners", { count: video.learners }),
    t("admin.hiddenAt", { time: formatDateTime(video.hiddenAt, locale) }),
  ].filter(Boolean);
  return (
    <li className={ROW}>
      <span className="flex min-w-0 flex-col items-start gap-1.5">
        <Badge variant="error" label={t("admin.hiddenBadge")} />
        <span className="font-semibold break-words">{title}</span>
        <span className="text-xs break-words text-fg-muted">{figures.join(" · ")}</span>
        {video.reason ? (
          <span className="text-sm break-words">{t("admin.reasonShown", { reason: video.reason })}</span>
        ) : null}
      </span>
      <span className="shrink-0 self-start sm:self-center">
        <Button
          size="sm"
          variant="secondary"
          label={t("admin.show")}
          onClick={() => onChoose({ videoId: video.videoId, title, hidden: false })}
        />
      </span>
    </li>
  );
}

function Pager({
  page,
  size,
  total,
  onChange,
}: {
  page: number;
  size: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const t = useTranslations("publicVideos");
  return total > size ? (
    <Pagination
      size="sm"
      label={t("pagination")}
      page={page + FIRST_URL_PAGE}
      pageSize={size}
      totalItems={total}
      onChange={(next) => onChange(next - FIRST_URL_PAGE)}
    />
  ) : null;
}

function PageGone({ onFirst }: { onFirst: () => void }) {
  const t = useTranslations("publicVideos");
  return (
    <EmptyState
      title={t("pageGoneTitle")}
      description={t("pageGoneNote")}
      actions={<Button variant="secondary" label={t("firstPage")} onClick={onFirst} />}
    />
  );
}

function Failed({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("publicVideos"),
    tRoot = useTranslations();
  return (
    <ErrorState
      title={t("loadFailed")}
      description={getApiErrorMessage(error, tRoot)}
      retryLabel={t("retry")}
      onRetry={retry}
    />
  );
}

function Loading() {
  return (
    <LoadingRegion>
      <TableSkeleton />
    </LoadingRegion>
  );
}
