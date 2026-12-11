"use client";
import dynamic from "next/dynamic";
const InstructorPublishPage = dynamic(() =>
  import("./InstructorPublishPage").then((module) => module.InstructorPublishPage),
);
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const LegacyPublishPreflightPage = dynamic(() =>
  import("./LegacyPublishPreflightPage").then((module) => module.LegacyPublishPreflightPage),
);
export function PublishPreflightPage({ courseSlug }: { courseSlug: string }) {
  const preview = useOptionalInstructorPreview();
  return preview ? <InstructorPublishPage courseSlug={courseSlug} /> : <LegacyPublishPreflightPage />;
}
