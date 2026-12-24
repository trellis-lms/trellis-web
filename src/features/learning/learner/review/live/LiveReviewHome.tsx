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
  useReviewSettings,
  useReviewToday,
  useReviewTotals,
  useSaveReviewSettings,
} from "@/entities/learning/review/review.queries";
import { studyDayStart } from "@/entities/learning/review/review.selectors";
import type { ReviewOverview } from "@/entities/learning/review/review.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { DeckList } from "../home/DeckList";
import { ForecastChart } from "../home/ForecastChart";
import { ProgressBlock } from "../home/ProgressBlock";
import { ReviewGuideEmpty } from "../home/ReviewGuideEmpty";
import { ReviewHomeHeader } from "../home/ReviewHomeHeader";
import { TodayCard } from "../home/TodayCard";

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
 * The review home on the backend: today's counts, the cards by state, the decks and the coming days.
 * The streak, retention, minutes studied and the calendar wait for the server to keep them, so
 * they are not shown here.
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
  const settings = useReviewSettings();
  const saveSettings = useSaveReviewSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [guideSeen, setGuideSeen] = useState(readGuideSeen);

  const queries = [queue, totals, decks, forecast];
  const failed = queries.find((query) => query.isError);
  const total = totals.data?.total ?? 0;
  const showTour = tourOpen || (total > 0 && !guideSeen);

  async function openSettings() {
    if (!settings.data && (await settings.refetch()).isError) {
      toast({ body: t("live.settingsFailed"), tone: TOAST_TONES.ERROR });
      return;
    }
    setSettingsOpen(true);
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
  } else if (!queue.data || !totals.data || !decks.data || !forecast.data) {
    body = <Skeleton className="h-96 w-full rounded-card" aria-label={t("loading")} />;
  } else if (!total) {
    body = <ReviewGuideEmpty />;
  } else {
    const { counts } = queue.data;
    const today = queue.data.studyDay;
    const days = forecast.data.map(toDayDue);
    const nextDay = days.find((day) => day.day > today && day.count > 0);
    const work = counts.newCards + counts.learning + counts.reviews;
    const overview: ReviewOverview = {
      due: counts.learning + counts.reviews,
      fresh: counts.newCards,
      minutes: work ? Math.max(1, Math.ceil((work * DEFAULT_ANSWER_SECONDS) / SECONDS_PER_MINUTE)) : 0,
      streak: 0,
      retention: null,
      buckets: toBuckets(totals.data),
      total,
      nextDue: nextDay ? studyDayStart(nextDay.day, zone) : null,
    };
    body = (
      <div className="flex min-w-0 flex-col gap-6">
        <TodayCard overview={overview} />
        <div className="grid min-w-0 gap-6 lg:grid-cols-2 lg:items-start">
          <ProgressBlock overview={overview} showHistory={false} />
          <div className="flex min-w-0 flex-col gap-6">
            <DeckList decks={decks.data.map(toReviewDeck)} />
            <ForecastChart days={days} today={today} />
          </div>
        </div>
      </div>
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
      {settingsOpen && settings.data ? (
        <ReviewSettingsDialog
          settings={toSentenceSettings(settings.data)}
          onSave={(next) =>
            saveSettings
              .mutateAsync({
                automatic: next.automatic,
                perDay: next.newPerDay,
                version: settings.data.version,
              })
              .then(
                () => true,
                () => false,
              )
          }
          onClose={() => setSettingsOpen(false)}
        />
      ) : null}
      {showTour ? <ReviewGuide step={tourStep} onStepChange={setTourStep} onClose={closeTour} /> : null}
    </div>
  );
}
