"use client";

import { useTranslations } from "next-intl";
import {
  CAPTION_SOURCE_IDS,
  CAPTION_SOURCE_NAMES,
} from "@/entities/adminCaptionSources/captionSources.constants";
import type { CaptionSourceId } from "@/entities/adminCaptionSources/captionSources.types";

/** What a capped source is called: its product name, or the translated name of the video check. */
export function useCaptionSourceName(): (id: CaptionSourceId) => string {
  const t = useTranslations("adminCaptions");
  return (id) =>
    id === CAPTION_SOURCE_IDS.AVAILABILITY ? t("availability.title") : CAPTION_SOURCE_NAMES[id];
}
