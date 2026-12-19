import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
import { MessagingPage } from "@/features/messaging/pages/MessagingPage";
import type { Locale } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("messaging.title");

// The teaching area's own entry, so a click never leaves it; it shares the page until it gets class threads.
export default async function StudioMessagesRoute({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <MessagingPage componentMessages={await getLearningComponentMessages()} />;
}
