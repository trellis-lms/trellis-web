import type { Locale } from "@/i18n/routing";
import { AI_CENTS_PER_UNIT, AI_CURRENCY } from "@/entities/adminAi/adminAi.constants";
import { formatNumber } from "@/shared/lib/format";
export function formatAiCost(cents: number, locale: Locale): string {
  return formatNumber(cents / AI_CENTS_PER_UNIT, locale, { style: "currency", currency: AI_CURRENCY });
}
export function parseAiCost(value: string): number {
  return /^\d+(\.\d{1,2})?$/.test(value.trim()) ? Math.round(Number(value) * AI_CENTS_PER_UNIT) : Number.NaN;
}
