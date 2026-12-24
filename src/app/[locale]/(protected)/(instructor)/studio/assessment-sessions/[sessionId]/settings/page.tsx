import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { setRequestLocale } from "next-intl/server";
import { RoundSwitch } from "@/features/learning/studio/sessions/live/RoundSwitches";
import type { Locale } from "@/i18n/routing";
export default async function Page({ params }: { params: Promise<{ locale: Locale; sessionId: string }> }) {
  const { locale, sessionId } = await params;
  setRequestLocale(locale);
  return <RoundSwitch sessionId={sessionId} section={SESSION_PANELS.SETTINGS} />;
}
