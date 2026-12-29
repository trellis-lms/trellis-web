"use client";

import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import type { ReactNode } from "react";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";

/** Shows its children only while video study is switched on, so the home page never advertises a closed door. */
export function VideoStudyGate({ children }: { children: ReactNode }) {
  const isEnabled = useIsRouteOpen(VIDEO_STUDY_ROUTES.library);
  return isEnabled ? children : null;
}
