"use client";
import { CATALOG_COURSES } from "@/entities/learning/courses/course.fixtures";
import { Icon } from "@astryxdesign/core/Icon";
import { BookOpen } from "@/ui/icons/lucide";
import { CourseArtwork } from "../../shared/CourseArtwork";
const COURSE_ARTWORK_SIZES = "44px";
export function CourseProgressArtwork({ slug }: { slug: string }) {
  const art = CATALOG_COURSES.find((course) => course.slug === slug)?.art;
  return art ? (
    <CourseArtwork
      art={art}
      title=""
      sizes={COURSE_ARTWORK_SIZES}
      className="size-11 shrink-0 rounded-control"
    />
  ) : (
    <Icon icon={BookOpen} size="md" className="text-fg-subtle" />
  );
}
