"use client";

import type { ReactNode } from "react";
import { useFeatureFlag } from "@/entities/appConfig/appConfig.queries";
import { cn } from "@/ui/lib/cn";

/**
 * The band right after the video showcase. The showcase (surface) is there only while `videoStudy` is
 * on, so this band reads the same flag to keep backgrounds alternating either way: canvas after the
 * showcase, surface straight after the canvas journey.
 */
export function AfterShowcaseBand({ children }: { children: ReactNode }) {
  const isShowcaseShown = useFeatureFlag("videoStudy");
  return <section className={cn(isShowcaseShown ? "bg-canvas" : "bg-surface")}>{children}</section>;
}
