"use client";

import { useEffect, useRef } from "react";
import {
  useUpdateVideoLearnerSettings,
  useVideoLearner,
} from "@/entities/learning/videoStudy/videoStudy.queries";
import { VIDEO_LEARNER_DEFAULTS } from "@/entities/learning/videoStudy/videoStudy.constants";

function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

/**
 * A new learner starts on the server default (UTC), which would date every answer, streak and
 * review day in UTC. Adopt the browser's zone once, only while the server still has the default,
 * so a zone chosen later is never overwritten. Renders nothing.
 */
export function LearnerTimeZoneSync() {
  const learner = useVideoLearner();
  const { mutate } = useUpdateVideoLearnerSettings();
  const attempted = useRef(false);
  const data = learner.data;

  // Pushing a value to the server is an external-system sync, so an effect is the right tool.
  useEffect(() => {
    if (!data || attempted.current || data.timeZone !== VIDEO_LEARNER_DEFAULTS.TIME_ZONE) return;
    const zone = browserTimeZone();
    attempted.current = true;
    if (!zone || zone === VIDEO_LEARNER_DEFAULTS.TIME_ZONE) return;
    mutate({
      timeZone: zone,
      dailyNewLimit: data.dailyNewLimit,
      dailyReviewLimit: data.dailyReviewLimit,
    });
  }, [data, mutate]);

  return null;
}
