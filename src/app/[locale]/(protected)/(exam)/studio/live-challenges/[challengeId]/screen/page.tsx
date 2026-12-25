import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { ExamFrame } from "@/features/learning/shared/assessment/ExamFrame";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
import { LiveProjectorSwitch } from "@/features/learning/studio/liveChallenge/LiveHostSwitch";

export const generateMetadata = createLocalizedMetadata("liveChallenge.classTitle");

export default async function Page({ params }: { params: Promise<{ locale: Locale; challengeId: string }> }) {
  const { locale, challengeId } = await params;
  setRequestLocale(locale);
  return (
    <ExamFrame componentMessages={await getLearningComponentMessages()}>
      {/* Outside the app shell, which gates the other teaching pages. */}
      <RequirePermission permission={PERMISSIONS.TEACH}>
        <LiveProjectorSwitch roomId={decodeURIComponent(challengeId)} />
      </RequirePermission>
    </ExamFrame>
  );
}
