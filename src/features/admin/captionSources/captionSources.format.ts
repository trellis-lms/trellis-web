import type { Locale } from "next-intl";
import { CAPTION_CURRENCY, MICROS_PER_DOLLAR } from "@/entities/adminCaptionSources/captionSources.constants";
import { formatNumber } from "@/shared/lib/format";

export function formatCaptionCost(micros: number, locale: Locale): string {
  return formatNumber(micros / MICROS_PER_DOLLAR, locale, {
    style: "currency",
    currency: CAPTION_CURRENCY,
    maximumFractionDigits: 3,
  });
}
