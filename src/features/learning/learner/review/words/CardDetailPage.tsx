"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { isReviewMocked } from "@/mocks/domains";

// Like the word list, the card page loads its forms and charts after the route's shell.
const CardDetailContent = dynamic(() => import("./CardDetailContent").then((mod) => mod.CardDetailContent), {
  ssr: false,
  loading: () => <CardSkeleton />,
});

const LiveCardDetail = dynamic(() => import("../live/LiveCardDetail").then((mod) => mod.LiveCardDetail), {
  ssr: false,
  loading: () => <CardSkeleton />,
});

function CardSkeleton() {
  const t = useTranslations("learnerReview");
  return <Skeleton className="h-96 w-full rounded-card" aria-label={t("loading")} />;
}

export function CardDetailPage({ cardId }: { cardId: string }) {
  return isReviewMocked() ? <CardDetailContent cardId={cardId} /> : <LiveCardDetail cardId={cardId} />;
}
