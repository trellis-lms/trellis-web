"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";

/** The study screen's shape while the transcript loads: header, stage, controls and the side panel. */
export function StudyLoading() {
  const t = useTranslations("videoStudy");
  return (
    <section className="py-6 lg:py-8">
      <div role="status" aria-busy="true" aria-label={t("loading")} className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-64 rounded-control" />
          <Skeleton className="h-9 w-full max-w-xl rounded-control" />
        </div>
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_27rem]">
          <div className="flex flex-col gap-4">
            <Skeleton className="aspect-video w-full rounded-dialog" />
            <Skeleton className="h-28 w-full rounded-dialog" />
          </div>
          <Skeleton className="h-112 w-full rounded-dialog lg:h-176" />
        </div>
      </div>
    </section>
  );
}
