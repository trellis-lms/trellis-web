import { setRequestLocale } from "next-intl/server";
import { PublishPreflightPage } from "@/features/learning/studio/publishing/PublishPreflightPage";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale; courseSlug: string }> };

export default async function PublishRoute({ params }: PageProps) {
  const { locale, courseSlug } = await params;
  setRequestLocale(locale);
  return <PublishPreflightPage courseSlug={courseSlug} />;
}
