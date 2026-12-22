"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";

/** Says that a sentence just got wrong will be asked again, and where. */
export function InReviewNote() {
  const t = useTranslations("videoPractice.result");
  if (!isReleaseRouteAvailable(LEARNING_ROUTES.review)) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <p className="min-w-0 flex-1 basis-48 text-sm text-fg-muted">{t("inReview")}</p>
      <Button
        size="sm"
        variant="ghost"
        label={t("openReview")}
        href={LEARNING_ROUTES.review}
        target="_blank"
      />
    </div>
  );
}
