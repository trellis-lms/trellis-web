"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import type { PracticeEntry } from "@/entities/learning/videoStudy/practice/videoPractice.api";
import {
  PRACTICE_GOOD_SCORE,
  PRACTICE_PASS_SCORE,
} from "@/entities/learning/videoStudy/practice/videoPractice.constants";
import { SelfRatingBadge } from "@/features/learning/shared/SelfRatingBadge";
import { formatDateTime } from "@/shared/lib/format";
import { cn } from "@/ui/lib/cn";
import { formatMs } from "../shared/video.format";

export type PracticeEntryRowProps = {
  entry: PracticeEntry;
  /** What the row offers to do with the answer (practise again, open the video). */
  action: ReactNode;
  /** Names the video when the row is outside of it (the library list). */
  videoTitle?: string;
};

function scoreTone(score: number): string {
  if (score >= PRACTICE_PASS_SCORE) return "text-success";
  if (score >= PRACTICE_GOOD_SCORE) return "text-fg";
  return "text-warning";
}

/** The score of a typed exercise, or the learner's own rating of a sentence they said. */
function EntryResult({ result }: { result: PracticeEntry["result"] }) {
  const t = useTranslations("videoStudy.practiceHistory");
  if (result.isSelfRated) return result.rating ? <SelfRatingBadge rating={result.rating} /> : null;
  return (
    <span className={cn("text-sm font-semibold", scoreTone(result.score))}>
      {t("score", { score: result.score })}
    </span>
  );
}

/** One answered exercise: the exercise kind, the sentence, the result and when it was answered. */
export function PracticeEntryRow({ entry, action, videoTitle }: PracticeEntryRowProps) {
  const t = useTranslations("videoStudy.practiceHistory");
  const locale = useLocale();

  return (
    <li className="flex flex-col gap-2 px-3 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge variant="blue" label={t(`kinds.${entry.kind}`)} />
        <EntryResult result={entry.result} />
        <span className="font-mono text-xs text-fg-subtle">{formatMs(entry.segmentStartMs)}</span>
        <time dateTime={entry.answeredAt} className="text-xs text-fg-subtle">
          {formatDateTime(entry.answeredAt, locale)}
        </time>
      </div>
      {videoTitle ? <p className="line-clamp-1 text-xs text-fg-muted">{videoTitle}</p> : null}
      <p className="text-sm text-fg">{entry.sentence}</p>
      <div>{action}</div>
    </li>
  );
}
