"use client";
import dynamic from "next/dynamic";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const Preview = dynamic(() =>
  import("./InstructorMaterialsPage").then((module) => module.InstructorMaterialsPage),
);
const Legacy = dynamic(() =>
  import("../../learner/resources/ResourceLibraryPage").then((module) => module.ResourceLibraryPage),
);
export function StudioResourcesPage() {
  return useOptionalInstructorPreview() ? <Preview /> : <Legacy />;
}
