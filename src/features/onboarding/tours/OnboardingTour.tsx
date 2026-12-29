"use client";

import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useWorkspaceNavigation } from "@/features/learning/shared/WorkspaceNavigationContext";
import { usePathname, useRouter } from "@/i18n/navigation";
import { GuideTour } from "@/ui/feedback/GuideTour";
import { useTourData } from "../hooks/useTourData";
import type { TourStepId } from "../shared/onboarding.constants";
import { openTourChain } from "../shared/onboarding.role";
import { endTour, moveTour, skipMissingStep, type TourState } from "../shared/tour.store";
import { TOUR_STEPS } from "./tourSteps";

/** Walks one role's chain across the real pages: opens each step's page and points at its control. */
export function OnboardingTour({ tour }: { tour: TourState }) {
  const t = useTranslations("onboarding");
  const pathname = usePathname();
  const router = useRouter();
  const workspace = useWorkspaceNavigation();
  const opened = useRef<TourStepId | null>(null);

  const { closed } = useAreaSwitches();
  const chain = openTourChain(tour.role, closed);
  const data = useTourData(tour.role);
  const steps = chain.flatMap((id) => {
    const href = !data || tour.missing.includes(id) ? null : TOUR_STEPS[id].href(data);
    return href ? [{ id, href, targetId: TOUR_STEPS[id].targetId }] : [];
  });
  // A step that cannot be shown gives way to the next one that can, and past the last the tour ends.
  const from = tour.stepId ? chain.indexOf(tour.stepId) : 0;
  const current = steps.find((step) => chain.indexOf(step.id) >= from);
  const id = current?.id;
  const href = current?.href;
  const isLoading = data === undefined;

  useEffect(() => {
    if (isLoading) return;
    if (!id || !href) {
      endTour();
      return;
    }
    // Only a change of step opens a page: the browser's back button is not undone.
    if (opened.current === id) return;
    opened.current = id;
    if (pathname === href) return;
    if (workspace) workspace.navigate(href);
    else router.push(href);
  }, [isLoading, id, href, pathname, router, workspace]);

  if (!current) return null;
  const index = steps.indexOf(current);
  return (
    <GuideTour
      steps={steps.map((step) => ({
        id: step.id,
        // Measured only on its own page, so the previous page is never searched for it.
        ...(step === current && pathname === step.href ? { targetId: step.targetId } : {}),
        title: t(`steps.${step.id}.title`),
        body: t(`steps.${step.id}.body`),
      }))}
      step={index}
      onStepChange={(next) => {
        const target = steps[next];
        if (target) moveTour(target.id);
      }}
      onTargetMissing={() => skipMissingStep(current.id)}
      onClose={endTour}
      label={t("tour.label")}
      stepCountLabel={t("tour.count", { current: index + 1, total: steps.length })}
      labels={{ next: t("tour.next"), back: t("tour.back"), skip: t("tour.skip"), done: t("tour.done") }}
    />
  );
}
