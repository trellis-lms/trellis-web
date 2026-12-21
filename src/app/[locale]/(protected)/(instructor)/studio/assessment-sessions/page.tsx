import { redirect } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import type { Locale } from "@/i18n/routing";

// Rounds are listed on the exam catalog now; this keeps old links and bookmarks working.
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  redirect({ href: STUDIO_ROUTES.studioExamRounds, locale });
}
