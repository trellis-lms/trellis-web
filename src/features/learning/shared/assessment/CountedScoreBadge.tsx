"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";

const BADGE_VARIANT = "success";

/** Marks, among several attempts of one round, the one whose score counts. */
export function CountedScoreBadge() {
  const t = useTranslations("learnerRounds.results");
  return <Badge variant={BADGE_VARIANT} label={t("counted")} />;
}
