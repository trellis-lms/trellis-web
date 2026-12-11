"use client";
import { useTranslations } from "next-intl";
import type { LearnerError } from "@/entities/learning/preview/learnerPreview.types";
export function LearnerActionNotice({ error, saved }: { error: LearnerError | null; saved?: boolean }) {
  const t = useTranslations("learnerPractice");
  return error ? (
    <p role="alert" className="text-sm text-danger">
      {t(`errors.${error}`)}
    </p>
  ) : saved ? (
    <p role="status" className="text-sm text-success">
      {t("savedLocal")}
    </p>
  ) : null;
}
