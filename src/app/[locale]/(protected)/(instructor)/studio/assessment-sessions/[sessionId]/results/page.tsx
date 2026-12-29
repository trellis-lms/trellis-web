import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { setRequestLocale } from "next-intl/server";
import { isRoundsMocked } from "@/mocks/domains";
import { RoundSwitch } from "@/features/learning/studio/sessions/live/RoundSwitches";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
export default async function Page({ params }: { params: Promise<{ locale: Locale; sessionId: string }> }) {
  const { locale, sessionId } = await params;
  setRequestLocale(locale);
  // A round on the server shows its results on the round itself, so links to this section lead there.
  if (!isRoundsMocked()) redirect({ href: STUDIO_ROUTES.studioSession(sessionId), locale });
  return <RoundSwitch sessionId={sessionId} section={SESSION_PANELS.RESULTS} />;
}
