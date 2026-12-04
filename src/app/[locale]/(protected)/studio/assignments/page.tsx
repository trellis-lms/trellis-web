import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { StudioCourseAssignmentsPage } from "@/features/learning/studio/groups/StudioCourseAssignmentsPage";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("instructor.groups.assignments");

export default async function AssignmentsRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <StudioCourseAssignmentsPage />;
}
