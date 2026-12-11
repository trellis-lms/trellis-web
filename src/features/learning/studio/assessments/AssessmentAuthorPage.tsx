"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const PreviewPage = dynamic(
  () => import("./InstructorAssessmentPage").then((module) => module.InstructorAssessmentPage),
  { loading: () => <Skeleton className="h-80 w-full rounded-card" /> },
);
const LegacyPage = dynamic(() =>
  import("./LegacyAssessmentAuthorPage").then((module) => module.LegacyAssessmentAuthorPage),
);
export function AssessmentAuthorPage({ assessmentId }: { assessmentId: string }) {
  const preview = useOptionalInstructorPreview();
  return preview ? <PreviewPage assessmentId={assessmentId} /> : <LegacyPage />;
}
