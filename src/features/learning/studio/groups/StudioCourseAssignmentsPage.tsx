"use client";
import dynamic from "next/dynamic";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const Preview = dynamic(() =>
  import("./CourseAssignmentsPage").then((module) => module.CourseAssignmentsPage),
);
export function StudioCourseAssignmentsPage() {
  return useOptionalInstructorPreview() ? <Preview /> : null;
}
