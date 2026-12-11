"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { useAdminPreview } from "../providers/AdminPreviewProvider";

export function AdminTechnicalDetails({ children }: { children: ReactNode }) {
  const t = useTranslations("adminAccess.product");
  const { can } = useAdminPreview();
  if (!can(CAPABILITIES.DIAGNOSTICS_READ)) {
    return null;
  }
  return (
    <details className="rounded-control border border-border bg-surface px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-fg-muted">{t("technicalDetails")}</summary>
      <div className="mt-4 flex min-w-0 flex-col gap-3 text-sm">{children}</div>
    </details>
  );
}
