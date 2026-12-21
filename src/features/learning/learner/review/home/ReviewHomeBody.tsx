"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { FORECAST_DAYS } from "@/entities/learning/review/review.constants";
import { addDays, dueByDay, studyDayOf } from "@/entities/learning/review/review.selectors";
import { reviewDecks, reviewOverview } from "@/entities/learning/review/review.stats";
import type { ReviewStore } from "@/entities/learning/review/review.types";
import { DeckList } from "./DeckList";
import { ForecastChart } from "./ForecastChart";
import { ProgressBlock } from "./ProgressBlock";
import { ReviewCalendar } from "./ReviewCalendar";
import { ReviewGuideEmpty } from "./ReviewGuideEmpty";
import { TodayCard } from "./TodayCard";
import { HOME_TABS, type HomeTab } from "./reviewHome.constants";

// The games bring their own code; it loads only when the learner opens the exam tab.
const ExamsTab = dynamic(() => import("./ExamsTab").then((mod) => mod.ExamsTab), {
  ssr: false,
  loading: () => <TabSkeleton />,
});

function TabSkeleton() {
  const t = useTranslations("learnerReview");
  return <Skeleton className="h-72 w-full rounded-card" aria-label={t("loading")} />;
}

type Props = {
  store: ReviewStore & Parameters<typeof reviewDecks>[0];
  learnerId: string;
  now: string;
  zone: string;
};

/**
 * Everything on the review home under the header: Today, the two tabs, the progress and deck blocks,
 * the calendar and the forecast. It is one lazy chunk, so the route's first load carries only the header.
 */
export function ReviewHomeBody({ store, learnerId, now, zone }: Props) {
  const t = useTranslations("learnerReview");
  const [tab, setTab] = useState<HomeTab>(HOME_TABS.CARDS);
  const overview = reviewOverview(store, learnerId, now, zone);
  const today = studyDayOf(now, zone);
  const forecast = dueByDay(store, learnerId, today, addDays(today, FORECAST_DAYS - 1), now, zone);
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {overview.total ? <TodayCard overview={overview} /> : null}
      <TabList
        value={tab}
        onChange={(value) => setTab(value === HOME_TABS.EXAMS ? HOME_TABS.EXAMS : HOME_TABS.CARDS)}
        hasDivider
      >
        <Tab value={HOME_TABS.CARDS} label={t("tabs.cards")} />
        <Tab value={HOME_TABS.EXAMS} label={t("tabs.exams")} />
      </TabList>
      {tab === HOME_TABS.EXAMS ? (
        <ExamsTab />
      ) : !overview.total ? (
        <ReviewGuideEmpty />
      ) : (
        <div className="grid min-w-0 gap-6 lg:grid-cols-2 lg:items-start">
          <div className="flex min-w-0 flex-col gap-6">
            <ProgressBlock overview={overview} />
            <DeckList decks={reviewDecks(store, learnerId, now, zone)} />
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <ReviewCalendar store={store} learnerId={learnerId} now={now} zone={zone} />
            <ForecastChart days={forecast} today={today} />
          </div>
        </div>
      )}
    </div>
  );
}
