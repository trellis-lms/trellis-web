"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AdminPreviewProvider, useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { AdminWorkspaceProvider } from "../shared/providers/AdminWorkspaceProvider";
import { AdminOperationsProvider } from "../shared/providers/AdminOperationsProvider";
import { AdminContentProvider } from "../shared/providers/AdminContentProvider";
import { AdminAiProvider } from "../shared/providers/AdminAiProvider";
import { AdminCaptionSourcesProvider } from "../shared/providers/AdminCaptionSourcesProvider";
import { PreviewScenarioPanel } from "../shared/preview/PreviewScenarioPanel";

export function AdminPreviewEnvironment({ children }: { children: ReactNode }) {
  return (
    <AdminPreviewProvider>
      <WorkspaceEnvironment>{children}</WorkspaceEnvironment>
    </AdminPreviewProvider>
  );
}

function WorkspaceEnvironment({ children }: { children: ReactNode }) {
  const t = useTranslations("adminAccess");
  const { resetToken } = useAdminPreview();
  return (
    <AdminWorkspaceProvider key={resetToken}>
      <AdminOperationsProvider>
        <AdminContentProvider>
          <AdminAiProvider>
            <div className="mb-4 flex flex-col gap-3">
              <p className="rounded-control bg-warning-subtle px-4 py-2 text-center text-xs text-fg">
                {t("preview.banner")}
              </p>
              <PreviewScenarioPanel />
            </div>
            <AdminCaptionSourcesProvider>{children}</AdminCaptionSourcesProvider>
          </AdminAiProvider>
        </AdminContentProvider>
      </AdminOperationsProvider>
    </AdminWorkspaceProvider>
  );
}
