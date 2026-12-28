"use client";

import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import type { ReactNode } from "react";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { cn } from "@/ui/lib/cn";

/**
 * The bands right after the video showcase. The showcase (surface) is there only while video study is
 * open, so these bands read the same flag to keep backgrounds alternating either way. The `first` band
 * is canvas after the showcase and surface straight after the canvas journey; the `second` one, which
 * follows it, takes the other tone.
 */
export type AfterShowcasePosition = "first" | "second";

export function AfterShowcaseBand({
  children,
  position = "first",
  labelledBy,
}: {
  children: ReactNode;
  position?: AfterShowcasePosition;
  labelledBy?: string;
}) {
  const isShowcaseShown = useIsRouteOpen(VIDEO_STUDY_ROUTES.library);
  const isCanvas = isShowcaseShown === (position === "first");
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(isCanvas ? "bg-canvas" : "border-y border-border bg-surface")}
    >
      {children}
    </section>
  );
}
