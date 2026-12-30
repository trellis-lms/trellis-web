"use client";

import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { isRouteOpen } from "@/shared/navigation/appAreas.utils";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";

/**
 * Video study as the top of the phone page offers it: on until the server says otherwise. These parts
 * are in the first screenful, where appearing late would push the page down on nearly every visit;
 * they only move on a server that has video study switched off.
 */
export function useIsVideoStudyOffered() {
  const { closed, isAnswered } = useAreaSwitches();
  return !isAnswered || isRouteOpen(VIDEO_STUDY_ROUTES.library, closed);
}
