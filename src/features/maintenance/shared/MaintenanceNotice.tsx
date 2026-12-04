"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Settings } from "@/ui/icons/lucide";
import type { MaintenanceConfig } from "@/entities/maintenance/maintenance.preview";
export function MaintenanceNotice({ config }: { config: MaintenanceConfig }) {
  const t = useTranslations("adminAccess.maintenance");
  return (
    <section className="w-full max-w-xl rounded-card border border-border bg-surface p-6 text-center sm:p-10">
      <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-control bg-info-subtle text-fg-brand">
        <Icon icon={Settings} size="lg" />
      </div>
      <p className="mb-3 text-xs font-semibold text-fg-brand">{t("publicEyebrow")}</p>
      <h1 className="text-2xl font-semibold break-words sm:text-3xl">{config.title || t("publicTitle")}</h1>
      <p className="mt-4 text-sm leading-relaxed break-words whitespace-pre-wrap text-fg-muted">
        {config.message || t("defaultMessage")}
      </p>
      <p className="mt-5 text-xs text-fg-muted">{t("publicHint")}</p>
    </section>
  );
}
