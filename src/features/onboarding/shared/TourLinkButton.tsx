"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { GUIDE_KEYS, GUIDE_STATES, type GuideRole } from "@/entities/guides/guides.constants";
import { useGuide } from "@/entities/guides/guides.queries";
import { CircleHelp } from "@/ui/icons/lucide";
import type { TourStepId } from "./onboarding.constants";
import { isOnboardingReleased } from "./onboarding.role";
import { startTour } from "./tour.store";

/** "Show me how", on an empty screen or a getting-started card: opens the tour at that step. */
export function TourLinkButton({ role, stepId }: { role: GuideRole; stepId?: TourStepId }) {
  const t = useTranslations("onboarding");
  const tourLinks = useGuide(role, GUIDE_KEYS.TOUR);
  if (!tourLinks.isReady || tourLinks.state === GUIDE_STATES.OFF || !isOnboardingReleased(role)) return null;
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
