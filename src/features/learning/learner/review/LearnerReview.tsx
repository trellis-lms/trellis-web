"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useHadOnboardingOverlay } from "@/features/onboarding/hooks/useOnboardingOverlay";
import { sentenceCardSettings } from "@/entities/learning/review/review.selectors";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { CircleHelp, Library, Settings } from "@/ui/icons/lucide";
import { GUIDE_TARGETS } from "./home/reviewHome.constants";
import { useReviewLearner } from "./shared/useReviewLearner";

// This route sits close to its size budget, so only the header loads with it. Today, the tabs and
// everything under them are one chunk that loads next; the guide is another.
const ReviewHomeBody = dynamic(() => import("./home/ReviewHomeBody").then((mod) => mod.ReviewHomeBody), {
  ssr: false,
  loading: () => <BodySkeleton />,
});
const ReviewGuide = dynamic(() => import("./home/ReviewGuide").then((mod) => mod.ReviewGuide), {
  ssr: false,
});

const ReviewSettingsDialog = dynamic(
  () => import("./home/ReviewSettingsDialog").then((mod) => mod.ReviewSettingsDialog),
  { ssr: false },
);

function BodySkeleton() {
  const t = useTranslations("learnerReview");
  return <Skeleton className="h-96 w-full rounded-card" aria-label={t("loading")} />;
}

/**
 * Review home: what to do today, how it is going, where the cards come from. No card is answered here;
 * the session and the word list are their own pages. Released papers to replay live on the Practice page.
 */
export function LearnerReview() {
  const t = useTranslations("learnerReview"),
    learner = useReviewLearner();
  const [tourOpen, setTourOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const hadOnboarding = useHadOnboardingOverlay();

  const hasCards = learner
    ? learner.store.reviewCards.some((card) => card.learnerId === learner.learnerId)
    : false;
  const seen = learner ? learner.store.reviewGuideSeen.includes(learner.learnerId) : true;
  const hasReviewed = learner
    ? learner.store.reviewLogs.some((log) => log.learnerId === learner.learnerId)
    : false;
  // The tour opens by itself once, for someone who has never reviewed; anyone who has knows the page
  // and would only be interrupted. "Hướng dẫn" opens it on demand. A learner with no cards
  // also sees the steps written out under the tabs, because there is nothing to point at yet.
  const showTour = tourOpen || (hasCards && !hasReviewed && !seen && !hadOnboarding);

  function closeTour() {
    setTourOpen(false);
    setTourStep(0);
    learner?.preview.markReviewGuideSeen();
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        </div>
        {learner ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              label={t("guide.open")}
              icon={<Icon icon={CircleHelp} size="sm" />}
              onClick={() => {
                setTourStep(0);
                setTourOpen(true);
              }}
            />
            <Button
              variant="ghost"
              label={t("settings.open")}
              icon={<Icon icon={Settings} size="sm" />}
              onClick={() => setSettingsOpen(true)}
            />
            <span id={GUIDE_TARGETS.WORDS}>
              <Button
                variant="secondary"
                label={t("wordsLink")}
                icon={<Icon icon={Library} size="sm" />}
                href={LEARNING_ROUTES.reviewWords}
              />
            </span>
          </div>
        ) : null}
      </header>
      {!learner ? (
        <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
      ) : (
        <ReviewHomeBody
          store={learner.store}
          learnerId={learner.learnerId}
          now={learner.now}
          zone={learner.zone}
        />
      )}
      {learner && settingsOpen ? (
        <ReviewSettingsDialog
          settings={sentenceCardSettings(learner.store, learner.learnerId)}
          onSave={(settings) => learner.preview.saveSentenceSettings(settings).ok}
          onClose={() => setSettingsOpen(false)}
        />
      ) : null}
      {showTour ? <ReviewGuide step={tourStep} onStepChange={setTourStep} onClose={closeTour} /> : null}
    </div>
  );
}
