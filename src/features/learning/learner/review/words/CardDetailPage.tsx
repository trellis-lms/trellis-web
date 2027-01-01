"use client";

import dynamic from "next/dynamic";
import { isReviewMocked } from "@/mocks/domains";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { CardSkeleton } from "@/ui/loading/SkeletonShapes";

// Like the word list, the card page loads its forms and charts after the route's shell.
const CardDetailContent = dynamic(() => import("./CardDetailContent").then((mod) => mod.CardDetailContent), {
  ssr: false,
  loading: () => (
    <LoadingRegion>
      <CardSkeleton />
    </LoadingRegion>
  ),
});

const LiveCardDetail = dynamic(() => import("../live/LiveCardDetail").then((mod) => mod.LiveCardDetail), {
  ssr: false,
  loading: () => (
    <LoadingRegion>
      <CardSkeleton />
    </LoadingRegion>
  ),
});

export function CardDetailPage({ cardId }: { cardId: string }) {
  return isReviewMocked() ? <CardDetailContent cardId={cardId} /> : <LiveCardDetail cardId={cardId} />;
}
