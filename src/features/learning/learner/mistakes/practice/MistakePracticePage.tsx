"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";

const MistakePractice = dynamic(() => import("./MistakePractice").then((mod) => mod.MistakePractice), {
  ssr: false,
  loading: () => <PracticeSkeleton />,
});

function PracticeSkeleton() {
  const t = useTranslations("mistakes");
  return <Skeleton className="h-96 w-full rounded-card" aria-label={t("loading")} />;
}

export function MistakePracticePage() {
  return <MistakePractice />;
}
