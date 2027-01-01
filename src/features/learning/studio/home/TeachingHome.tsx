"use client";

import dynamic from "next/dynamic";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { HomeSkeleton } from "@/ui/loading/SkeletonShapes";

// The home reads rounds, lessons and class figures; that code is one chunk loaded right after the
// route, which keeps the route's first load inside its size budget.
const TeachingHomePage = dynamic(() => import("./TeachingHomePage").then((mod) => mod.TeachingHomePage), {
  ssr: false,
  loading: () => (
    <LoadingRegion>
      <HomeSkeleton />
    </LoadingRegion>
  ),
});

export function TeachingHome() {
  return <TeachingHomePage />;
}
