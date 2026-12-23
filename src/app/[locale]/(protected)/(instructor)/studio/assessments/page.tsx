import { setRequestLocale } from "next-intl/server";
import { isAssessmentMocked } from "@/mocks/domains";
import { LiveExamListPage } from "@/features/learning/studio/assessments/live/LiveExamListPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { EXAM_CATALOG_TAB_PARAM, NEW_SESSION_CLASS_PARAM } from "@/shared/constants/routes/studio.routes";
import { AssessmentCatalogPage } from "@/features/learning/studio/assessments/AssessmentCatalogPage";
export const generateMetadata = createLocalizedMetadata("instructor.exams.title");
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const values = await params;
  setRequestLocale(values.locale);
  if (!isAssessmentMocked()) return <LiveExamListPage />;
  const query = await searchParams;
  const tab = query[EXAM_CATALOG_TAB_PARAM],
    classId = query[NEW_SESSION_CLASS_PARAM];
  return (
    <AssessmentCatalogPage
      initialTab={typeof tab === "string" ? tab : undefined}
      classId={typeof classId === "string" ? classId : undefined}
    />
  );
}
