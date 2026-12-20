"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import type { ReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import { attemptIntegrity } from "@/entities/learning/assessment/attemptIntegrity.selectors";

/** Small flags on a hand-in, only for what the teacher should look at; nothing when it is clean. */
export function AttemptFlags({ attempt }: { attempt: ReviewAttempt | undefined | null }) {
  const t = useTranslations("instructor.attemptRecord.flags");
  if (!attempt) return null;
  const flags = attemptIntegrity(attempt);
  if (!flags.needsReview) return null;
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-1">
      {flags.leftCount > 0 ? <Badge variant="warning" label={t("left", { count: flags.leftCount })} /> : null}
      {flags.deviceChanged ? <Badge variant="warning" label={t("device")} /> : null}
      {flags.networkChanged ? <Badge variant="warning" label={t("network")} /> : null}
      {flags.autoSubmitted ? <Badge variant="warning" label={t("auto")} /> : null}
    </span>
  );
}
