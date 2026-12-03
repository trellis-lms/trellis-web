"use client";
import dynamic from "next/dynamic";
import { InstructorPublishPage } from "./course/InstructorPublishPage";
import { useOptionalInstructorPreview } from "./shared/InstructorPreviewProvider";
const LegacyPublishPreflightPage = dynamic(() =>
  import("./LegacyPublishPreflightPage").then((module) => module.LegacyPublishPreflightPage),
);
export function PublishPreflightPage({ courseSlug }: { courseSlug: string }) {
  const preview = useOptionalInstructorPreview();
  return preview ? <InstructorPublishPage courseSlug={courseSlug} /> : <LegacyPublishPreflightPage />;
}
