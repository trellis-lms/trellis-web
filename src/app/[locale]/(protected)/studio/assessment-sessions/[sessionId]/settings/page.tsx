import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { setRequestLocale } from "next-intl/server";
import { SessionWorkspace } from "@/features/learning/studio/sessions/SessionWorkspace";
import type { Locale } from "@/i18n/routing";
export default async function Page({ params }: { params: Promise<{ locale: Locale; sessionId: string }> }) {
  const { locale, sessionId } = await params;
  setRequestLocale(locale);
  return <SessionWorkspace sessionId={sessionId} section={SESSION_PANELS.SETTINGS} />;
}
