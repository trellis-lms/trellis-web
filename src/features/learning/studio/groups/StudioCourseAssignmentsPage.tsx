"use client";
import dynamic from "next/dynamic";
import { useOptionalInstructorPreview } from "../shared/InstructorPreviewProvider";
const Preview = dynamic(() =>
  import("./CourseAssignmentsPage").then((module) => module.CourseAssignmentsPage),
);
const Legacy = dynamic(() => import("../../learner/AssignmentsPage").then((module) => module.AssignmentsPage));
export function StudioCourseAssignmentsPage() {
  return useOptionalInstructorPreview() ? <Preview /> : <Legacy />;
}
