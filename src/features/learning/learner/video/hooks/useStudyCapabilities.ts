"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useTranslationRouting } from "@/entities/appConfig/appConfig.queries";
import {
  UNDETECTED_CAPABILITIES,
  detectStudyCapabilities,
  routeStudyCapabilities,
  type StudyCapabilities,
} from "../shared/studyCapabilities";

const serverCapabilities = () => UNDETECTED_CAPABILITIES;
// The browser does not change while the page is open.
const noSubscription = () => () => {};

/** The best way this browser can do each part of video study; see `StudyCapabilities`. */
export function useStudyCapabilities(): StudyCapabilities {
  const detected = useSyncExternalStore(noSubscription, detectStudyCapabilities, serverCapabilities);
  const routing = useTranslationRouting();
  return useMemo(() => routeStudyCapabilities(detected, routing), [detected, routing]);
}
