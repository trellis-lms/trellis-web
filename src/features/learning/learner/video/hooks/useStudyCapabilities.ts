"use client";

import { useSyncExternalStore } from "react";
import {
  UNDETECTED_CAPABILITIES,
  detectStudyCapabilities,
  subscribeToCapabilities,
  type StudyCapabilities,
} from "../shared/studyCapabilities";

const serverCapabilities = () => UNDETECTED_CAPABILITIES;

/** The best way this browser can do each part of video study; see `StudyCapabilities`. */
export function useStudyCapabilities(): StudyCapabilities {
  return useSyncExternalStore(subscribeToCapabilities, detectStudyCapabilities, serverCapabilities);
}
