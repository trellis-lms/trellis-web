"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import type { VideoSorting } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import {
  PUBLIC_VIDEO_KINDS,
  PUBLIC_VIDEO_TOPICS,
  VIDEO_GROUP_CHOICES,
  VIDEO_SORT_OUTCOMES,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import { usePublicVideoLabels } from "@/features/learning/shared/publicVideos/usePublicVideoLabels";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";

const BADGES = {
  [VIDEO_SORT_OUTCOMES.SORTED]: "success",
  [VIDEO_SORT_OUTCOMES.GUESSED]: "warning",
  [VIDEO_SORT_OUTCOMES.NOT_SORTABLE]: "neutral",
  [VIDEO_SORT_OUTCOMES.FAILED]: "error",
} as const;

const SCORE_FORMAT = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;

/** A guess nobody has confirmed or replaced yet. */
export function isOpenGuess(sorting: VideoSorting): boolean {
  return (
    sorting.outcome === VIDEO_SORT_OUTCOMES.GUESSED && sorting.topicChoice === VIDEO_GROUP_CHOICES.AUTOMATIC
  );
}

/** How sorting ended for one video, in words, with the closest answers of a guess. */
export function SortingStatus({ sorting }: { sorting: VideoSorting }) {
  const t = useTranslations("publicVideos.admin.sorting"),
    labels = usePublicVideoLabels(),
    locale = useLocale() as Locale;

  let badge;
  if (sorting.isSorting) badge = <Badge variant="info" label={t("running")} />;
  else if (sorting.topicChoice === VIDEO_GROUP_CHOICES.ADMIN)
    badge = <Badge variant="info" label={t("byAdmin")} />;
  else if (sorting.outcome)
    badge = <Badge variant={BADGES[sorting.outcome]} label={t(`outcomes.${sorting.outcome}`)} />;
  else badge = <Badge variant="neutral" label={t("unknown")} />;

  function answers(
    scores: NonNullable<VideoSorting["detail"]>["topics"],
    name: (value: string) => string | undefined,
  ): string {
    return (scores ?? [])
      .flatMap((score) => {
        const label = score.value ? name(score.value) : undefined;
        return label ? [`${label} ${formatNumber(score.score ?? 0, locale, SCORE_FORMAT)}`] : [];
      })
      .join(" / ");
  }

  const isGuess = !sorting.isSorting && isOpenGuess(sorting);
  const topics = answers(sorting.detail?.topics, (value) => {
    const topic = Object.values(PUBLIC_VIDEO_TOPICS).find((known) => known === value);
    return topic && labels.topic(topic);
  });
  const kinds = answers(sorting.detail?.kinds, (value) => {
    const kind = Object.values(PUBLIC_VIDEO_KINDS).find((known) => known === value);
    return kind && labels.kind(kind);
  });
  return (
    <span className="flex min-w-0 flex-col items-start gap-1">
      {badge}
      {isGuess && topics ? <span className="text-xs break-words">{t("topics", { topics })}</span> : null}
      {isGuess && kinds ? <span className="text-xs break-words">{t("kinds", { kinds })}</span> : null}
      {isGuess && sorting.detail?.titleOnly ? (
        <span className="text-xs text-fg-muted">{t("titleOnly")}</span>
      ) : null}
    </span>
  );
}
