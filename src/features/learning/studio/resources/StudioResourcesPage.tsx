"use client";
import dynamic from "next/dynamic";
import { useOptionalInstructorPreview } from "../shared/InstructorPreviewContext";
const Preview = dynamic(() =>
  import("./InstructorMaterialsPage").then((module) => module.InstructorMaterialsPage),
);
const Legacy = dynamic(() =>
  import("../../learner/ResourceLibraryPage").then((module) => module.ResourceLibraryPage),
);
export function StudioResourcesPage() {
  return useOptionalInstructorPreview() ? <Preview /> : <Legacy />;
}
