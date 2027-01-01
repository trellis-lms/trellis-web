import { setRequestLocale } from "next-intl/server";
import { LiveRoundListPage } from "@/features/learning/studio/sessions/live/LiveRoundListPage";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { isRoundsMocked } from "@/mocks/domains";
import {
  NEW_SESSION_ASSESSMENT_PARAM,
  NEW_SESSION_CLASS_PARAM,
  STUDIO_ROUTES,
} from "@/shared/constants/routes/studio.routes";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Sample rounds are listed on the exam catalog; this keeps old links and bookmarks working.
  if (isRoundsMocked()) redirect({ href: STUDIO_ROUTES.studioExamRounds, locale });
  const query = await searchParams;
  const assessment = query[NEW_SESSION_ASSESSMENT_PARAM],
    classId = query[NEW_SESSION_CLASS_PARAM];
  return (
    <LiveRoundListPage
      assessmentId={typeof assessment === "string" ? assessment : undefined}
      classId={typeof classId === "string" ? classId : undefined}
    />
  );
}
