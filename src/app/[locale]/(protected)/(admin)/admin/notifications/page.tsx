import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { Suspense } from "react";
import { AdminNoticesPage } from "@/features/notification/pages/AdminNoticesPage";
import type { Locale } from "@/i18n/routing";

type NotificationsPageProps = { params: Promise<{ locale: Locale }> };

export const generateMetadata = createLocalizedMetadata("notification.admin.title");

export default async function AdminNotificationsPage({ params }: NotificationsPageProps) {
  setRequestLocale((await params).locale);
  return (
    <Suspense>
      <AdminNoticesPage />
    </Suspense>
  );
}
