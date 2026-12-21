"use client";

import { useTranslations } from "next-intl";
import { exerciseKindOfWire } from "@/entities/learning/videoPractice/exerciseRegistry";
import type { ExerciseKind } from "@/entities/learning/videoPractice/videoPractice.types";
import type { PracticeEntry } from "@/entities/learning/videoStudy/practice/videoPractice.api";
import { useLatestPractice } from "@/entities/learning/videoStudy/practice/videoPractice.queries";
import { getApiErrorMessage } from "@/shared/api/errors";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { PracticeHistoryPanel } from "../components/PracticeHistoryPanel";

type Props = {
  videoId: string;
  /** Seeks to the answered sentence and opens the exercise it was answered in; undefined: kind not practisable. */
  onPractise: (entry: PracticeEntry, kind: ExerciseKind | undefined) => void;
};

/** The learner's latest answer in each sentence of this video; mounted only while its panel is open. */
export function HistoryTab({ videoId, onPractise }: Props) {
  const tAll = useTranslations();
  const practice = useLatestPractice(videoId, true);
  let state: ScreenState = SCREEN_STATES.READY;
  if (practice.isPending) state = SCREEN_STATES.LOADING;
  else if (practice.isError) state = SCREEN_STATES.ERROR;
  else if (practice.data.items.length === 0) state = SCREEN_STATES.EMPTY;

  return (
    <PracticeHistoryPanel
      entries={practice.data?.items ?? []}
      state={state}
      errorMessage={practice.error ? getApiErrorMessage(practice.error, tAll) : undefined}
      onRetry={() => void practice.refetch()}
      onPractise={(entry) => onPractise(entry, exerciseKindOfWire(entry.kind))}
    />
  );
}
