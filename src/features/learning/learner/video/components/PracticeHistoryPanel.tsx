"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import type { PracticeEntry } from "@/entities/learning/videoStudy/practice/videoPractice.api";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { RotateCcw } from "@/ui/icons/lucide";
import { PracticeEntryRow } from "./PracticeEntryRow";

const SKELETON_ROWS = 3;

export type PracticeHistoryPanelProps = {
  /** The newest answer per exercise and segment of this video; the panel never keeps its own copy. */
  entries: readonly PracticeEntry[];
  state: ScreenState;
  /** Already mapped from the error code; shown when `state` is `error`. */
  errorMessage: string | undefined;
  onRetry: () => void;
  /** Seeks the player to the segment and opens the same exercise. */
  onPractise: (entry: PracticeEntry) => void;
};

/** "My practice": what the learner last answered in each sentence of this video, ready to redo. */
export function PracticeHistoryPanel({
  entries,
  state,
  errorMessage,
  onRetry,
  onPractise,
}: PracticeHistoryPanelProps) {
  const t = useTranslations("videoStudy.practiceHistory");

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-base font-semibold text-fg">{t("title")}</h3>
      {state === SCREEN_STATES.LOADING ? (
        <div role="status" aria-busy="true" aria-label={t("loading")} className="flex flex-col gap-2">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} className="h-16 w-full rounded-control" />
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
        <EmptyState isCompact title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : null}
      {state === SCREEN_STATES.READY ? (
        <>
          <p className="text-sm text-fg-muted">{t("count", { count: entries.length })}</p>
          <ul className="divide-y divide-border rounded-card border border-border bg-surface">
            {entries.map((entry) => (
              <PracticeEntryRow
                key={entry.id}
                entry={entry}
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    label={t("practiseAgain")}
                    icon={<Icon icon={RotateCcw} size="sm" />}
                    onClick={() => onPractise(entry)}
                  />
                }
              />
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
