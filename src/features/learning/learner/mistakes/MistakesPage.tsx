"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";

// Reading the misses out of papers, sets and videos brings their code; the route loads only this shell first.
const MistakesContent = dynamic(() => import("./MistakesContent").then((mod) => mod.MistakesContent), {
  ssr: false,
  loading: () => <MistakesSkeleton />,
});

function MistakesSkeleton() {
  const t = useTranslations("mistakes");
  return <Skeleton className="h-96 w-full rounded-card" aria-label={t("loading")} />;
}

export function MistakesPage() {
  return <MistakesContent />;
}
