"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const Preview = dynamic(
  () => import("./InstructorGradingQueue").then((module) => module.InstructorGradingQueue),
  { loading: () => <Skeleton className="h-80 w-full rounded-card" /> },
);
const Legacy = dynamic(() =>
  import("./LegacyGradingQueuePage").then((module) => module.LegacyGradingQueuePage),
);
export function GradingQueuePage() {
  return useOptionalInstructorPreview() ? <Preview /> : <Legacy />;
}
