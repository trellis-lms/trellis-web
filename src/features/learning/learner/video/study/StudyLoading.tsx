"use client";

import { useTranslations } from "next-intl";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { BlockSkeleton, range, RowsSkeleton } from "@/ui/loading/SkeletonBlocks";
import { cn } from "@/ui/lib/cn";
import { FIXED_STUDY_QUERY } from "../shared/phone";

/**
 * The study screen's shape while the transcript loads. An upright phone and anything narrower than a
 * desktop read top to bottom: video, caption line, transport row, tabs, lines. A desktop has the
 * stage on the left and the panel of lines beside it.
 */
export function StudyLoading() {
  const t = useTranslations("videoStudy");
  // Held to the window like the screen it stands for, so nothing scrolls while it is drawn.
  const isFixed = useMediaQuery(FIXED_STUDY_QUERY);
  return (
    <div
      data-fixed-screen={isFixed || undefined}
      className={cn(
        "flex flex-col px-3 py-2 sm:px-4 lg:min-h-0 lg:flex-1 lg:px-5 lg:py-4",
        isFixed && "min-h-0 flex-1",
      )}
    >
      <div
        role="status"
        aria-busy="true"
        aria-label={t("loading")}
        className={cn(
          "flex flex-col overflow-clip rounded-card border border-border bg-surface lg:min-h-0 lg:flex-1",
          isFixed && "min-h-0 flex-1",
        )}
      >
        {/* A short phone gives these lines to the transcript, here as on the screen itself. */}
        <div className="flex flex-col gap-1.5 border-b border-border px-4 py-2 md:py-3 lg:px-5 max-md:[@media(max-height:700px)]:sr-only">
          <BlockSkeleton className="h-6 w-64 max-w-full rounded-control" />
          <BlockSkeleton className="h-5 w-40 rounded-control" />
        </div>
        <div
          className={cn(
            "flex flex-col lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_26rem] xl:grid-cols-[minmax(0,1fr)_28rem]",
            isFixed && "min-h-0 flex-1",
          )}
        >
          <div className="flex min-w-0 flex-col lg:border-r lg:border-border">
            <BlockSkeleton className="aspect-video h-auto min-h-50 rounded-none lg:aspect-auto lg:min-h-96 lg:flex-1" />
            <div className="flex min-h-14 flex-col items-center justify-center gap-1.5 border-t border-border px-3 lg:min-h-24">
              <BlockSkeleton className="h-5 w-3/4 rounded-control" from={1} />
              <BlockSkeleton className="h-4 w-1/2 rounded-control" from={1} />
            </div>
            <div className="flex items-center gap-2 border-y border-border px-2 py-1.5 lg:border-b-0 lg:px-4 lg:py-3">
              {range(3).map((button) => (
                <BlockSkeleton key={button} className="size-9 shrink-0 rounded-control" from={2} />
              ))}
              <BlockSkeleton className="h-2 min-w-0 flex-1 rounded-control" from={2} />
              <BlockSkeleton className="h-9 w-16 shrink-0 rounded-control" from={2} />
            </div>
          </div>
          <div
            className={cn("flex min-w-0 flex-col border-border max-lg:border-t", isFixed && "min-h-0 flex-1")}
          >
            <div className="flex gap-3 border-b border-border px-4 py-2 lg:pt-3">
              {range(4).map((tab) => (
                <BlockSkeleton key={tab} className="h-6 w-16 rounded-control" from={3} />
              ))}
            </div>
            <div className={cn("p-2", isFixed && "min-h-0 flex-1 overflow-hidden")}>
              <RowsSkeleton count={5} from={4} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
