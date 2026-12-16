"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { useCan } from "@/entities/auth/auth.queries";
import { ADMIN_ENTRY_PERMISSIONS } from "@/entities/auth/auth.constants";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";

export function AdminNavigationLink({ className }: { className?: string }) {
  const t = useTranslations("common.nav");
  const { canAny } = useCan();
  if (!canAny(ADMIN_ENTRY_PERMISSIONS)) return null;
  return (
    <Button variant="ghost" size="sm" className={className} href={SITE_ROUTES.admin} label={t("admin")} />
  );
}
