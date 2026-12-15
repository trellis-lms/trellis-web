"use client";
import dynamic from "next/dynamic";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const Preview = dynamic(() =>
  import("./InstructorLearnersPage").then((module) => module.InstructorLearnersPage),
);
const Legacy = dynamic(() => import("./LegacyLearnersPage").then((module) => module.LegacyLearnersPage));
export function LearnersPage() {
  return useOptionalInstructorPreview() ? <Preview /> : <Legacy />;
}
