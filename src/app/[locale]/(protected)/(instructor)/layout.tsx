import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
import type { Locale } from "@/i18n/routing";
import { AppShell } from "@/features/shell/AppShell";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";

export default async function InstructorLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  setRequestLocale((await params).locale as Locale);
  return (
    <AppShell area={AREA_IDS.INSTRUCTOR} componentMessages={await getLearningComponentMessages()}>
      {children}
    </AppShell>
  );
}
