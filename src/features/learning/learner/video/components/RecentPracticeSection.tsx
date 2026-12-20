"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Link } from "@/i18n/navigation";
import type { PracticeEntry } from "@/entities/learning/videoStudy/practice/videoPractice.api";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { Play } from "@/ui/icons/lucide";
import { PracticeEntryRow } from "./PracticeEntryRow";

const SKELETON_ROWS = 3;

export type RecentPracticeSectionProps = {
  entries: readonly PracticeEntry[];
  state: ScreenState;
  errorMessage: string | undefined;
  onRetry: () => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  /** Titles of the videos in the library, to name a row; a video not in it is shown without one. */
  titles: ReadonlyMap<string, string>;
};

/** The learner's latest answers across every video, newest first, each opening its video. */
export function RecentPracticeSection({
  entries,
  state,
  errorMessage,
  onRetry,
  hasMore,
  isLoadingMore,
  onLoadMore,
  titles,
}: RecentPracticeSectionProps) {
  const t = useTranslations("videoStudy.practiceHistory");

  return (
    <section aria-labelledby="video-practice-heading" className="flex flex-col gap-6">
      <h2 id="video-practice-heading" className="text-2xl font-semibold text-fg md:text-3xl">
        {t("recentTitle")}
      </h2>
      {state === SCREEN_STATES.LOADING ? (
        <div role="status" aria-busy="true" aria-label={t("loading")} className="flex flex-col gap-2">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} className="h-20 w-full rounded-control" />
          ))}
        </div>
      ) : null}
      {state === SCREEN_STATES.ERROR ? (
        <ErrorState
          title={t("errorTitle")}
          description={errorMessage}
          retryLabel={t("retry")}
          onRetry={onRetry}
        />
      ) : null}
      {state === SCREEN_STATES.EMPTY ? (
        <EmptyState
          icon={<Icon icon={Play} size="lg" />}
          title={t("emptyTitle")}
          description={t("recentEmptyDescription")}
        />
      ) : null}
      {state === SCREEN_STATES.READY ? (
        <>
          <ul className="divide-y divide-border rounded-card border border-border bg-surface">
            {entries.map((entry) => (
              <PracticeEntryRow
                key={entry.id}
                entry={entry}
                videoTitle={titles.get(entry.videoId)}
                action={
                  <Link
                    href={VIDEO_STUDY_ROUTES.study(entry.videoId, { transcript: entry.transcriptId })}
                    className="text-sm font-semibold text-fg-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {t("openVideo")}
                  </Link>
                }
              />
            ))}
          </ul>
          {hasMore ? (
            <div className="flex justify-center">
              <Button
                variant="secondary"
                label={t("loadMore")}
                isLoading={isLoadingMore}
                onClick={onLoadMore}
              />
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
