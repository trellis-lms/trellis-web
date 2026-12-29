"use client";

import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import type { ComponentProps } from "react";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { Section } from "@/ui/layout/Section";

/**
 * The course shelf's section. The video showcase (surface) sits above it only while video study is
 * open, so the shelf reads the same flag to keep the backgrounds alternating either way: canvas after
 * the showcase, surface straight after the canvas feature cards.
 */
export function FeaturedSection(props: Omit<ComponentProps<typeof Section>, "variant">) {
  const isShowcaseShown = useIsRouteOpen(VIDEO_STUDY_ROUTES.library);
  return <Section variant={isShowcaseShown ? "canvas" : "surface"} {...props} />;
}
