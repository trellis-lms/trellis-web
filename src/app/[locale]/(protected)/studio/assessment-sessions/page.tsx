import { setRequestLocale } from "next-intl/server";
import { SessionListPage } from "@/features/learning/studio/sessions/SessionListPage";
import type { Locale } from "@/i18n/routing";
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <SessionListPage />;
}
