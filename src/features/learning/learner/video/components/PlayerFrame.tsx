"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { cn } from "@/ui/lib/cn";

export type PlayerFrameProps = {
  /** Callback ref of the empty element `useYouTubePlayer` appends its iframe to. */
  containerRef: (element: HTMLDivElement | null) => void;
  isReady: boolean;
  /** Lets the desktop workspace stretch the frame to the free height instead of a fixed 16:9 box. */
  className?: string;
};

/** A 16:9 box for the player, flush with the top of the stage card. The skeleton sits under the iframe, so it disappears once video paints. */
export function PlayerFrame({ containerRef, isReady, className }: PlayerFrameProps) {
  const t = useTranslations("videoStudy.player");
  return (
    <div className={cn("relative aspect-video w-full overflow-hidden bg-surface-sunken", className)}>
      {isReady ? null : <Skeleton className="absolute inset-0 size-full" />}
      <div ref={containerRef} aria-label={t("label")} role="region" className="absolute inset-0" />
    </div>
  );
}
