import type { Locale } from "next-intl";
import { CAPTION_CURRENCY, MICROS_PER_DOLLAR } from "@/entities/adminCaptionSources/captionSources.constants";
import { formatNumber } from "@/shared/lib/format";

/** One call costs a fraction of a cent, so amounts under a dollar keep a third decimal. */
const SMALL_AMOUNT_DECIMALS = 3;
const AMOUNT_DECIMALS = 2;

export function formatCaptionCost(micros: number, locale: Locale): string {
  return formatNumber(micros / MICROS_PER_DOLLAR, locale, {
    style: "currency",
    currency: CAPTION_CURRENCY,
    maximumFractionDigits: micros < MICROS_PER_DOLLAR ? SMALL_AMOUNT_DECIMALS : AMOUNT_DECIMALS,
  });
}
