import type { Locale } from "next-intl";
import { CAPTION_CURRENCY, MICROS_PER_DOLLAR } from "@/entities/adminCaptionSources/captionSources.constants";
import { captionSuccessRate } from "@/entities/adminCaptionSources/captionSources.selectors";
import type { CaptionUsage } from "@/entities/adminCaptionSources/captionSources.types";
import { formatNumber } from "@/shared/lib/format";

/** One call costs a fraction of a cent, so amounts under a dollar keep a third decimal. */
const SMALL_AMOUNT_DECIMALS = 3;
const AMOUNT_DECIMALS = 2;

/** A rate that cannot be said yet: calls were made and none has ended. */
const UNKNOWN_RATE = "—";

export function formatCaptionCost(micros: number, locale: Locale): string {
  return formatNumber(micros / MICROS_PER_DOLLAR, locale, {
    style: "currency",
    currency: CAPTION_CURRENCY,
    maximumFractionDigits: micros < MICROS_PER_DOLLAR ? SMALL_AMOUNT_DECIMALS : AMOUNT_DECIMALS,
  });
}

/** Null when there was no call to rate. */
export function formatCaptionSuccessRate(usage: CaptionUsage, locale: Locale): string | null {
  if (!usage.calls) return null;
  const rate = captionSuccessRate(usage);
  return rate === null ? UNKNOWN_RATE : formatNumber(rate, locale, { style: "percent" });
}
