"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { StartGuideRole } from "@/entities/instructor/model/startGuide.preview";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { CircleHelp } from "@/ui/icons/lucide";
import type { TourStepId } from "./onboarding.constants";
import { isOnboardingReleased } from "./onboarding.role";
import { startTour } from "./tour.store";

/** "Show me how", on an empty screen or a getting-started card: opens the tour at that step. */
export function TourLinkButton({ role, stepId }: { role: StartGuideRole; stepId?: TourStepId }) {
  const t = useTranslations("onboarding");
  const preview = useOptionalInstructorPreview();
  if (!preview || !isOnboardingReleased(role)) return null;
  return (
    <Button
      variant="ghost"
      size="sm"
      icon={<Icon icon={CircleHelp} size="sm" />}
      label={stepId ? t("showStep") : t("welcome.start")}
      onClick={() => startTour(role, stepId ?? null)}
    />
  );
}
