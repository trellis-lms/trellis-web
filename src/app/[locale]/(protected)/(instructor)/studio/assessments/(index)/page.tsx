import { setRequestLocale } from "next-intl/server";
import { isAssessmentMocked } from "@/mocks/domains";
import { LiveExamListPage } from "@/features/learning/studio/assessments/live/LiveExamListPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import {
  EXAM_CATALOG_TAB_PARAM,
  EXAM_CATALOG_TABS,
  NEW_SESSION_CLASS_PARAM,
} from "@/shared/constants/routes/studio.routes";
import { SharedExamsPage } from "@/features/learning/studio/assessments/sharing/SharedExamsPage";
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
  const query = await searchParams;
  const tab = query[EXAM_CATALOG_TAB_PARAM];
  if (tab === EXAM_CATALOG_TABS.SHARED) return <SharedExamsPage />;
  if (!isAssessmentMocked()) return <LiveExamListPage />;
  const classId = query[NEW_SESSION_CLASS_PARAM];
  return (
    <AssessmentCatalogPage
      initialTab={typeof tab === "string" ? tab : undefined}
      classId={typeof classId === "string" ? classId : undefined}
    />
  );
}
