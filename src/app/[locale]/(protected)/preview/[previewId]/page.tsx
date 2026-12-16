import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { PreviewCoursePage } from "@/features/preview/pages/PreviewCoursePage";
import type { Locale } from "@/i18n/routing";
import { PREVIEW_COURSE_QUERY } from "@/shared/constants/routes/preview.routes";

export const generateMetadata = createLocalizedMetadata("preview.title");

type PageProps = {
  params: Promise<{ locale: Locale; previewId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PreviewRoute({ params, searchParams }: PageProps) {
  const { locale, previewId } = await params;
  setRequestLocale(locale);
  const course = (await searchParams)[PREVIEW_COURSE_QUERY];
  return (
    <PreviewCoursePage previewId={previewId} courseCode={typeof course === "string" ? course : undefined} />
  );
}
