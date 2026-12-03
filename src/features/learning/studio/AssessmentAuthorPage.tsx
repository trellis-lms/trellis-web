"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useOptionalInstructorPreview } from "./shared/InstructorPreviewProvider";
const PreviewPage = dynamic(
  () => import("./questions/InstructorAssessmentPage").then((module) => module.InstructorAssessmentPage),
  { loading: () => <Skeleton className="h-80 w-full rounded-card" /> },
);
const LegacyPage = dynamic(() =>
  import("./LegacyAssessmentAuthorPage").then((module) => module.LegacyAssessmentAuthorPage),
);
export function AssessmentAuthorPage({ assessmentId }: { assessmentId: string }) {
  const preview = useOptionalInstructorPreview();
  return preview ? <PreviewPage assessmentId={assessmentId} /> : <LegacyPage />;
}
