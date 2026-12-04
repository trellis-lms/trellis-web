"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { useMaintenancePreview, refreshMaintenancePreview } from "@/entities/maintenance/maintenance.preview";
import { MaintenanceNotice } from "../shared/MaintenanceNotice";
export function MaintenancePage() {
  const state = useMaintenancePreview();
  const t = useTranslations("adminAccess.maintenance");
  if (!state) return null;
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-canvas px-4 py-10">
      <MaintenanceNotice config={state} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="secondary" label={t("checkAgain")} onClick={refreshMaintenancePreview} />
        <Button variant="ghost" label={t("adminLogin")} href={AUTH_ROUTES.login} />
        {!state.enabled ? <Button label={t("home")} href={SITE_ROUTES.home} /> : null}
      </div>
      <p className="max-w-xl text-center text-xs text-fg-muted">{t("mockNotice")}</p>
    </main>
  );
}
