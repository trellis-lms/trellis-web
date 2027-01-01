"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useReviewGames } from "@/entities/learning/reviewGames/reviewGames.queries";
import type { ReviewSelection } from "@/entities/learning/reviewGames/reviewGames.types";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { FIRST_URL_PAGE } from "@/shared/constants/pagination";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Gamepad2, ListChecks, Trophy } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";

// A game and its motion library load when a student opens a paper, not with the list.
const ReviewGamePanel = dynamic(() => import("./ReviewGamePanel").then((mod) => mod.ReviewGamePanel), {
  ssr: false,
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-64" />
    </LoadingRegion>
  ),
});

const SKELETON_HEIGHT = 208;

/**
 * Released papers replayed as games: a 60-second race over the questions with a short key, and flip
 * cards. The server hands out only the questions whose keys the release shows.
 */
export function ExamGames() {
  const t = useTranslations("learnerReview.games"),
    tRoot = useTranslations();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [openRound, setOpenRound] = useState<string | null>(null);
  // Kept per paper while the student stays on the page, so coming back reuses it.
  const [selections, setSelections] = useState<ReadonlyMap<string, ReviewSelection>>(new Map());
  const needle = useDebouncedValue(search.trim());
  const list = useReviewGames({ q: needle, page });

  const data = list.data;
  // A round taken back elsewhere can leave the page asked for behind the last one.
  const lastPage = data ? Math.max(Math.ceil(data.total / data.size) - 1, 0) : 0;
  if (data && !list.isPlaceholderData && page > lastPage) setPage(lastPage);

  function body() {
    if (openRound)
      return (
        <ReviewGamePanel
          key={openRound}
          roundId={openRound}
          selection={selections.get(openRound)}
          onSelectionChange={(selection) => setSelections(new Map(selections).set(openRound, selection))}
          onClose={() => setOpenRound(null)}
        />
      );
    if (ApiError.is(list.error) && list.error.status === HTTP_STATUS.FORBIDDEN)
      return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
    if (list.isError)
      return (
        <ErrorState
          title={t("loadFailed")}
          description={getApiErrorMessage(list.error, tRoot)}
          retryLabel={t("retry")}
          onRetry={() => void list.refetch()}
        />
      );
    if (!data)
      return (
        <div role="status" aria-label={t("loading")}>
          <Skeleton height={SKELETON_HEIGHT} />
        </div>
      );
    if (!data.total && !needle)
      return (
        <div className="flex min-w-0 items-start gap-3 rounded-card border border-border bg-surface p-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-canvas">
            <Icon icon={Gamepad2} size="md" color="secondary" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">{t("emptyTitle")}</p>
            <p className="mt-1 text-sm text-fg-muted">{t("emptyNote")}</p>
          </div>
        </div>
      );
    return (
      <>
        <div className="max-w-md min-w-0">
          <TextInput
            type="search"
            label={t("search")}
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(0);
            }}
            autoComplete="off"
          />
        </div>
        {data.items.length ? (
          <ul
            aria-busy={list.isPlaceholderData || undefined}
            className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {data.items.map((row) => (
              <li
                key={row.roundId}
                className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5"
              >
                <div className="min-w-0">
                  <p className="font-semibold break-words">{row.name}</p>
                  {row.className ? (
                    <p className="text-xs break-words text-fg-muted">
                      {row.formerClass ? t("formerClass", { name: row.className }) : row.className}
                    </p>
                  ) : null}
                </div>
                <dl className="grid grid-cols-3 gap-2 text-sm">
                  <div className="rounded-control bg-canvas px-3 py-2">
                    <dt className="text-xs text-fg-muted">{t("questions")}</dt>
                    <dd className="font-semibold">{row.questions}</dd>
                  </div>
                  <div className="rounded-control bg-canvas px-3 py-2">
                    <dt className="text-xs text-fg-muted">{t("missed")}</dt>
                    <dd className={cn("font-semibold", row.missed > 0 && "text-danger")}>{row.missed}</dd>
                  </div>
                  <div className="rounded-control bg-canvas px-3 py-2">
                    <dt className="flex items-center gap-1 text-xs text-fg-muted">
                      <Icon icon={Trophy} size="sm" className="text-warning" />
                      {t("best")}
                    </dt>
                    <dd className="font-semibold">
                      {row.bestScore === undefined || row.bestScore === null
                        ? t("noBest")
                        : t("points", { score: row.bestScore })}
                    </dd>
                  </div>
                </dl>
                {row.partial ? (
                  <span className="self-start">
                    <Badge variant="neutral" label={t("partial")} />
                  </span>
                ) : null}
                <div className="mt-auto">
                  <Button
                    size="sm"
                    variant="primary"
                    label={t("picker.open")}
                    icon={<Icon icon={ListChecks} size="sm" />}
                    onClick={() => setOpenRound(row.roundId)}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={t("noMatch.title")}
            description={t("noMatch.note")}
            actions={<Button variant="secondary" label={t("noMatch.clear")} onClick={() => setSearch("")} />}
          />
        )}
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
      </>
    );
  }

  return (
    <section className="min-w-0 space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
      </div>
      {body()}
    </section>
  );
}
