import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
import { MessagingPage } from "@/features/messaging/pages/MessagingPage";
import type { Locale } from "@/i18n/routing";
import { MESSAGE_THREAD_PARAM } from "@/shared/constants/routes/studio.routes";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const generateMetadata = createLocalizedMetadata("messaging.title");

export default async function StudioMessagesRoute({ params, searchParams }: PageProps) {
  setRequestLocale((await params).locale);
  const thread = (await searchParams)[MESSAGE_THREAD_PARAM];
  return (
    <MessagingPage
      componentMessages={await getLearningComponentMessages()}
      area={AREA_IDS.INSTRUCTOR}
      initialThreadId={typeof thread === "string" ? thread : null}
    />
  );
}
