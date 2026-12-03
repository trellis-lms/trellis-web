"use client";

import dynamic from "next/dynamic";
import { STUDIO_COURSE } from "@/entities/learning/studio.fixtures";
import { useOptionalInstructorPreview } from "./shared/InstructorPreviewProvider";
import { InstructorCourseWorkspace } from "./course/InstructorCourseWorkspace";

const LegacyCourseStudioPage = dynamic(() =>
  import("./LegacyCourseStudioPage").then((module) => module.LegacyCourseStudioPage),
);

export function CourseStudioPage({ courseSlug = STUDIO_COURSE.slug }: { courseSlug?: string }) {
  const preview = useOptionalInstructorPreview();
  return preview ? <InstructorCourseWorkspace courseSlug={courseSlug} /> : <LegacyCourseStudioPage />;
}
