"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { DEFAULT_ANSWER_SECONDS, FORECAST_DAYS } from "@/entities/learning/review/review.constants";
import {
  toBuckets,
  toDayDue,
  toReviewDeck,
  toSentenceSettings,
} from "@/entities/learning/review/review.mappers";
import {
  useReviewDecks,
  useReviewForecast,
  useReviewProgress,
  useReviewSettings,
  useReviewToday,
  useReviewTotals,
  useSaveReviewSettings,
} from "@/entities/learning/review/review.queries";
import { studyDayStart } from "@/entities/learning/review/review.selectors";
import type { ReviewOverview } from "@/entities/learning/review/review.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { viewerTimeZone } from "@/shared/lib/timeZone";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { ReviewGuideEmpty } from "../home/ReviewGuideEmpty";
import { ReviewHomeHeader } from "../home/ReviewHomeHeader";
import { ReviewHomeLayout } from "../home/ReviewHomeLayout";
import { useReviewSettingsDialog } from "../shared/useReviewSettingsDialog";
import { LiveReviewCalendar } from "./LiveReviewCalendar";

const ReviewGuide = dynamic(() => import("../home/ReviewGuide").then((mod) => mod.ReviewGuide), {
  ssr: false,
});
const ReviewSettingsDialog = dynamic(
  () => import("../home/ReviewSettingsDialog").then((mod) => mod.ReviewSettingsDialog),
  { ssr: false },
);

const SECONDS_PER_MINUTE = 60;
/** The guide is shown by itself once per browser; the server does not keep that flag. */
const GUIDE_SEEN_KEY = "trellis.reviewGuideSeen";

function readGuideSeen(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_SEEN_KEY) !== null;
  } catch {
    return true;
  }
}

/**
 * The review home on the backend. Today's cards come first: the streak and the calendar each fail on
 * their own, with their own retry, and never hide them.
 */
export function LiveReviewHome() {
  const t = useTranslations("learnerReview"),
    tRoot = useTranslations(),
    toast = useAppToast();
  const zone = viewerTimeZone();
  const queue = useReviewToday();
  const totals = useReviewTotals();
  const decks = useReviewDecks();
  const forecast = useReviewForecast(FORECAST_DAYS);
  const progress = useReviewProgress();
  const settings = useReviewSettings();
  const saveSettings = useSaveReviewSettings();
  const settingsDialog = useReviewSettingsDialog();
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [guideSeen, setGuideSeen] = useState(readGuideSeen);

  const queries = [queue, totals, decks, forecast];
  const failed = queries.find((query) => query.isError);
  // Waited for once, so the minutes do not change under the reader; its retries do not hold the page.
  const isProgressAwaited = progress.isPending && progress.failureCount === 0;
  const total = totals.data?.total ?? 0;
  const showTour = tourOpen || (total > 0 && !guideSeen && !settingsDialog.isShown);

  async function openSettings() {
    if (!settings.data && (await settings.refetch()).isError) {
      toast({ body: t("live.settingsFailed"), tone: TOAST_TONES.ERROR });
      return;
    }
    settingsDialog.open();
  }

  function closeTour() {
    setTourOpen(false);
    setTourStep(0);
    setGuideSeen(true);
    try {
      window.localStorage.setItem(GUIDE_SEEN_KEY, "1");
    } catch {
      // A browser that refuses storage shows the guide again next time; nothing else depends on it.
    }
  }

  let body;
  if (failed?.error) {
    body = (
      <ErrorState
        title={t("live.loadFailed")}
        description={getApiErrorMessage(failed.error, tRoot)}
        retryLabel={t("live.retry")}
        onRetry={() => queries.forEach((query) => void query.refetch())}
      />
    );
  } else if (!queue.data || !totals.data || !decks.data || !forecast.data || isProgressAwaited) {
    body = <Skeleton className="h-96 w-full rounded-card" aria-label={t("loading")} />;
  } else if (!total) {
    body = <ReviewGuideEmpty />;
  } else {
    const { counts } = queue.data;
    const today = queue.data.studyDay;
    const days = forecast.data.map(toDayDue);
    const nextDay = days.find((day) => day.day > today && day.count > 0);
    const work = counts.newCards + counts.learning + counts.reviews;
    const estimate = Math.ceil((work * DEFAULT_ANSWER_SECONDS) / SECONDS_PER_MINUTE);
    const overview: ReviewOverview = {
      due: counts.learning + counts.reviews,
      fresh: counts.newCards,
      minutes: progress.data?.minutesToday ?? estimate,
      streak: progress.data?.streak ?? null,
      retention: progress.data?.retention ?? null,
      buckets: toBuckets(totals.data),
      total,
      nextDue: nextDay ? studyDayStart(nextDay.day, zone) : null,
    };
    body = (
      <ReviewHomeLayout
        overview={overview}
        decks={decks.data.map(toReviewDeck)}
        forecast={days}
        today={today}
        calendar={<LiveReviewCalendar today={today} zone={zone} />}
        onRetryProgress={progress.isError && !progress.data ? () => void progress.refetch() : undefined}
      />
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <ReviewHomeHeader
        onGuide={() => {
          setTourStep(0);
          setTourOpen(true);
        }}
        onSettings={() => void openSettings()}
      />
      {body}
      {settingsDialog.isShown && settings.data ? (
        <ReviewSettingsDialog
          settings={toSentenceSettings(settings.data)}
          onSave={(next) =>
            saveSettings
              .mutateAsync({
                automatic: next.automatic,
                perDay: next.newPerDay,
                dailyGoalMinutes: next.dailyGoalMinutes,
                version: settings.data.version,
              })
              .then(
                () => true,
                () => false,
              )
          }
          onClose={settingsDialog.close}
        />
      ) : null}
      {showTour ? <ReviewGuide step={tourStep} onStepChange={setTourStep} onClose={closeTour} /> : null}
    </div>
  );
}
