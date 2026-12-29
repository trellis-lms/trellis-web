"use client";

import { useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { useMailAvailable } from "@/entities/appConfig/appConfig.queries";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";

const BANNER_TONE = "warning";

/** On the admin home, for those who can fix it, while no account mail can be sent. */
export function MailSetupNotice() {
  const t = useTranslations("adminEmail.notice");
  const { can } = useCan();
  const mailAvailable = useMailAvailable();
  if (mailAvailable || !can(PERMISSIONS.MAIL_SETTINGS_MANAGE)) return null;
  return (
    <Banner
      status={BANNER_TONE}
      title={t("title")}
      description={t("description")}
      endContent={<Button size="sm" variant="secondary" href={ADMIN_ROUTES.email} label={t("action")} />}
    />
  );
}
