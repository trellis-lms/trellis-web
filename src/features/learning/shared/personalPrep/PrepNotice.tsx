"use client";
import { useTranslations } from "next-intl";
import type { PrepOutcome } from "@/entities/learning/personalization/examPrep.types";
export function PrepNotice({ result }: { result: PrepOutcome | null }) {
  const t = useTranslations("personalPrep");
  return result && !result.ok ? (
    <p role="alert" className="text-sm text-danger">
      {t(`errors.${result.error}`)}
      {result.availableCount === undefined
        ? null
        : " " + t("eligibleCount", { count: result.availableCount })}
    </p>
  ) : null;
}
