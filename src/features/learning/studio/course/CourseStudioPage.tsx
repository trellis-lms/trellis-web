"use client";

import dynamic from "next/dynamic";
import { STUDIO_COURSE } from "@/entities/learning/studio/studio.fixtures";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { Skeleton } from "@astryxdesign/core/Skeleton";
const InstructorCourseWorkspace = dynamic(
  () => import("./InstructorCourseWorkspace").then((module) => module.InstructorCourseWorkspace),
  { loading: () => <Skeleton className="h-80 w-full rounded-card" /> },
);

const LegacyCourseStudioPage = dynamic(() =>
  import("./LegacyCourseStudioPage").then((module) => module.LegacyCourseStudioPage),
);

export function CourseStudioPage({ courseSlug = STUDIO_COURSE.slug }: { courseSlug?: string }) {
  const preview = useOptionalInstructorPreview();
  return preview ? <InstructorCourseWorkspace courseSlug={courseSlug} /> : <LegacyCourseStudioPage />;
}
