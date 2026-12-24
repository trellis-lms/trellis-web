"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { isReviewMocked } from "@/mocks/domains";

// The table, the selectors and the bulk bar are most of this route's weight; the route itself loads
// only this shell and fetches them next, so its first load stays near the app shell's size.
const WordListContent = dynamic(() => import("./WordListContent").then((mod) => mod.WordListContent), {
  ssr: false,
  loading: () => <WordListSkeleton />,
});

const LiveWordList = dynamic(() => import("../live/LiveWordList").then((mod) => mod.LiveWordList), {
  ssr: false,
  loading: () => <WordListSkeleton />,
});

function WordListSkeleton() {
  const t = useTranslations("learnerReview");
  return <Skeleton className="h-96 w-full rounded-card" aria-label={t("loading")} />;
}

export function WordListPage() {
  return isReviewMocked() ? <WordListContent /> : <LiveWordList />;
}
