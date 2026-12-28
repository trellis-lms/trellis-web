"use client";

import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { useEffect, useRef } from "react";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { useRestartHome } from "@/entities/learning/home/home.queries";
import { useRestartReview } from "@/entities/learning/review/review.queries";
import {
  useUpdateVideoLearnerSettings,
  useVideoLearner,
} from "@/entities/learning/videoStudy/videoStudy.queries";
import { VIDEO_LEARNER_DEFAULTS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { detectTimeZone } from "@/shared/lib/timeZone";

/**
 * Mounted once for everything behind sign-in. Only who may study has a zone stored on the server.
 */
export function TimeZoneSync() {
  // The zone is stored with video study, which answers only while that is open.
  const isOpen = useIsRouteOpen(VIDEO_STUDY_ROUTES.library);
  return useCan().can(PERMISSIONS.VIDEO_STUDY_USE) && isOpen ? <TimeZoneAdoption /> : null;
}

/**
 * A new learner starts on the server default (UTC), which would date every answer, streak and
 * review day in UTC. Adopt the browser's zone once, only while the server still has the default,
 * so a zone chosen later is never overwritten. Renders nothing.
 */
function TimeZoneAdoption() {
  const learner = useVideoLearner();
  const { mutateAsync } = useUpdateVideoLearnerSettings();
  const restartHome = useRestartHome();
  const restartReview = useRestartReview();
  const attempted = useRef(false);
  const data = learner.data;

  // Pushing a value to the server is an external-system sync, so an effect is the right tool.
  useEffect(() => {
    if (!data || attempted.current || data.timeZone !== VIDEO_LEARNER_DEFAULTS.TIME_ZONE) return;
    const zone = detectTimeZone();
    attempted.current = true;
    if (!zone || zone === VIDEO_LEARNER_DEFAULTS.TIME_ZONE) return;
    // Whatever was read before this was counted in UTC days. A failed save is tried again on the
    // next visit, and nothing changed, so there is nothing to say.
    mutateAsync({ timeZone: zone }).then(
      () => Promise.all([restartHome(), restartReview()]),
      () => undefined,
    );
  }, [data, mutateAsync, restartHome, restartReview]);

  return null;
}
