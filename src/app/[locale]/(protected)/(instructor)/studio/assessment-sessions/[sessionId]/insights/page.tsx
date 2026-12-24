import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isRoundsMocked } from "@/mocks/domains";
import { RoundSwitch } from "@/features/learning/studio/sessions/live/RoundSwitches";
import type { Locale } from "@/i18n/routing";
export default async function Page({ params }: { params: Promise<{ locale: Locale; sessionId: string }> }) {
  const { locale, sessionId } = await params;
  setRequestLocale(locale);
  // Results come with taking exams, which the server does not have yet.
  if (!isRoundsMocked()) notFound();
  return <RoundSwitch sessionId={sessionId} section={SESSION_PANELS.INSIGHTS} />;
}
