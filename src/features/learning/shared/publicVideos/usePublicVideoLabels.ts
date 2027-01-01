"use client";

import { useLocale, useTranslations } from "next-intl";
import { WORD_TOPICS } from "@/entities/learning/review/review.topics.constants";
import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import type {
  PublicVideo,
  PublicVideoTopic,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import { PUBLIC_VIDEO_TOPICS } from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import type { Locale } from "@/i18n/routing";
import { formatLanguage } from "@/shared/lib/format";

/** The words for a public video's language and groups. A code never reaches the screen. */
export function usePublicVideoLabels() {
  const t = useTranslations("publicVideos"),
    tStudy = useTranslations("videoStudy"),
    tReview = useTranslations("learnerReview"),
    locale = useLocale() as Locale;

  function language(code: string): string {
    const known = Object.values(CONTENT_LANGUAGES).find(
      (value) => value === code && value !== CONTENT_LANGUAGES.UNKNOWN,
    );
    if (known) return tStudy(`languages.${known}`);
    const name = formatLanguage(code, locale);
    return name.toLowerCase() === code.toLowerCase() ? t("otherLanguage") : name;
  }

  const kind = (value: NonNullable<PublicVideo["kind"]>) => t(`kinds.${value}`);
  const topic = (value: PublicVideoTopic) =>
    value === PUBLIC_VIDEO_TOPICS.OTHER ? t("otherTopic") : tReview(`topics.names.${WORD_TOPICS[value]}`);
  const length = (value: NonNullable<PublicVideo["lengthBand"]>) => t(`lengths.${value}`);
  const captions = (value: PublicVideo["captionKind"]) => t(`captions.${value}`);
  const unknownCaptions = () => t("captions.UNKNOWN");

  /** The groups a video was sorted into; one not sorted yet has none. */
  const groups = (video: PublicVideo): string[] => [
    ...(video.kind ? [kind(video.kind)] : []),
    ...(video.topic ? [topic(video.topic)] : []),
    ...(video.level ? [video.level] : []),
  ];

  return { language, kind, topic, length, captions, unknownCaptions, groups };
}
