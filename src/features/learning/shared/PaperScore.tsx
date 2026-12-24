"use client";
import { useLocale, useTranslations } from "next-intl";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";
import { cn } from "@/ui/lib/cn";
import { scoreTone } from "./scoreTone";

const DECIMALS = { maximumFractionDigits: 2 } as const;

/**
 * A whole paper's score on the 10-point scale. Papers add up to any total, so the exam's own points
 * only follow as a note, where there is room to explain them.
 */
export function PaperScore({
  score,
  maximum,
  className,
  hasPoints = false,
}: {
  score: number;
  maximum: number;
  className?: string;
  /** Also tells the points of the paper itself, when they are not out of 10 already. */
  hasPoints?: boolean;
}) {
  const t = useTranslations("learnerRounds"),
    locale = useLocale() as Locale;
  const scale = maximum > 0 ? GRADE_SCALE : maximum;
  const value = maximum > 0 ? (score / maximum) * GRADE_SCALE : score;
  return (
    <>
      <span className={cn("font-semibold whitespace-nowrap", scoreTone(score, maximum), className)}>
        {formatNumber(value, locale, DECIMALS)}
        <span className="text-xs font-normal text-fg-muted">/{formatNumber(scale, locale)}</span>
      </span>
      {hasPoints && maximum !== GRADE_SCALE ? (
        <span className="block text-xs font-normal text-fg-muted">
          {t("paperPoints", { score, maximum })}
        </span>
      ) : null}
    </>
  );
}
