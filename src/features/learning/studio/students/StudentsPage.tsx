"use client";
import dynamic from "next/dynamic";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const Preview = dynamic(() =>
  import("./InstructorLearnersPage").then((module) => module.InstructorLearnersPage),
);
const Legacy = dynamic(() => import("./LegacyStudentsPage").then((module) => module.LegacyStudentsPage));
export function StudentsPage() {
  return useOptionalInstructorPreview() ? <Preview /> : <Legacy />;
}
