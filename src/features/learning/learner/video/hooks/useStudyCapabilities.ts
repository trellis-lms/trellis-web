"use client";

import { useSyncExternalStore } from "react";
import {
  UNDETECTED_CAPABILITIES,
  detectStudyCapabilities,
  type StudyCapabilities,
} from "../shared/studyCapabilities";

// Nothing to subscribe to: browser capabilities do not change while the page is open.
const noSubscription = () => () => undefined;
const serverCapabilities = () => UNDETECTED_CAPABILITIES;

/** The best way this browser can do each part of video study; see `StudyCapabilities`. */
export function useStudyCapabilities(): StudyCapabilities {
  return useSyncExternalStore(noSubscription, detectStudyCapabilities, serverCapabilities);
}
