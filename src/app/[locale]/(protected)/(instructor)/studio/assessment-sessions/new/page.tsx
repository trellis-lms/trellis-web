import { setRequestLocale } from "next-intl/server";
import { NewSessionPage } from "@/features/learning/studio/sessions/NewSessionPage";
import type { Locale } from "@/i18n/routing";
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <NewSessionPage />;
}
