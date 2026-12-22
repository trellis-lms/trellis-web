"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";

// The home reads rounds, lessons and class figures; that code is one chunk loaded right after the
// route, which keeps the route's first load inside its size budget.
const TeachingHomePage = dynamic(() => import("./TeachingHomePage").then((mod) => mod.TeachingHomePage), {
  ssr: false,
  loading: () => <HomeSkeleton />,
});

function HomeSkeleton() {
  const t = useTranslations("teaching.home");
  return (
    <div className="flex min-w-0 flex-col gap-6" aria-busy="true" aria-label={t("loading")}>
      <Skeleton className="h-20 w-full rounded-card" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Skeleton className="h-20 rounded-card" />
        <Skeleton className="h-20 rounded-card" />
        <Skeleton className="h-20 rounded-card" />
        <Skeleton className="h-20 rounded-card" />
      </div>
      <Skeleton className="h-80 w-full rounded-card" />
    </div>
  );
}

export function TeachingHome() {
  return <TeachingHomePage />;
}
