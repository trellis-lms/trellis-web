"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { useMaintenance } from "@/entities/maintenance/maintenance.queries";
import { MaintenanceNotice } from "../shared/MaintenanceNotice";

export function MaintenancePage() {
  const state = useMaintenance();
  const t = useTranslations("adminAccess.maintenance");
  if (state.isPending) return null;
  // An unreadable state shows the default notice: this page is only reached when something blocked the visitor.
  const config = state.data ?? { enabled: true, title: "", message: "" };
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-canvas px-4 py-10">
      <MaintenanceNotice config={config} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          variant="secondary"
          label={t("checkAgain")}
          isLoading={state.isFetching}
          onClick={() => void state.refetch()}
        />
        {!config.enabled ? <Button label={t("home")} href={SITE_ROUTES.home} /> : null}
      </div>
    </main>
  );
}
