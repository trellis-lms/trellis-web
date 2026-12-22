"use client";
import { TOUR_STEP_IDS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useReviewGuideSteps } from "./ReviewGuide";

/** The home of a learner with no cards: the same steps as the tour, written out, and the way to the first video lesson. */
export function ReviewGuideEmpty() {
  const t = useTranslations("learnerReview.guide");
  const steps = useReviewGuideSteps();
  return (
    <section
      aria-label={t("emptyTitle")}
      className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5"
    >
      <div>
        <h2 className="text-lg font-semibold">{t("emptyTitle")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("emptyNote")}</p>
      </div>
      <ol className="flex flex-col gap-3">
        {steps.map((step, index) => (
          <li key={step.id} className="flex min-w-0 items-start gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-info-subtle text-sm font-semibold">
              {index + 1}
            </span>
            <span className="min-w-0">
              <span className="block font-medium">{step.title}</span>
              <span className="block text-sm text-fg-muted">{step.body}</span>
            </span>
          </li>
        ))}
      </ol>
      <span className="flex flex-wrap gap-2 self-start">
        <Button variant="primary" label={t("openVideo")} href={LEARNING_ROUTES.assignments} />
        <TourLink role={START_GUIDE_ROLES.STUDENT} stepId={TOUR_STEP_IDS.WORDS} />
      </span>
    </section>
  );
}
