import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import { InboxPage } from "@/features/notification/pages/InboxPage";

export const generateMetadata = createLocalizedMetadata("notification.inbox.title");

export default async function StudioNotificationsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <InboxPage area={AREA_IDS.INSTRUCTOR} />;
}
