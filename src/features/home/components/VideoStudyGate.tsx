"use client";

import type { ReactNode } from "react";
import { useFeatureFlag } from "@/entities/appConfig/appConfig.queries";

/** Shows its children only while video study is switched on, so the home page never advertises a closed door. */
export function VideoStudyGate({ children }: { children: ReactNode }) {
  const isEnabled = useFeatureFlag("videoStudy");
  return isEnabled ? children : null;
}
