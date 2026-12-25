"use client";
import { useLocale, useTranslations } from "next-intl";
import { ROUND_AUDIENCES } from "@/entities/examRounds/examRounds.constants";
import type { RoundAudience } from "@/entities/examRounds/examRounds.types";
import type { Locale } from "@/i18n/routing";
import { formatList } from "@/shared/lib/format";

/** Who a round is given to, in a few words: its classes, chosen students, or its link alone. */
export function useAudienceLabel(): (round: {
  audience: RoundAudience;
  classes: readonly { name: string }[];
}) => string {
  const t = useTranslations("examRounds.list"),
    locale = useLocale() as Locale;
  return ({ audience, classes }) =>
    audience === ROUND_AUDIENCES.CLASSES
      ? formatList(
          classes.map((entry) => entry.name),
          locale,
        )
      : t(audience === ROUND_AUDIENCES.LINK ? "linkOnly" : "chosen");
}
