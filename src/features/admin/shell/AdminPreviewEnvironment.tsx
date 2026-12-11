"use client";

import type { ReactNode } from "react";
import { AdminPreviewProvider, useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { AdminWorkspaceProvider } from "../shared/providers/AdminWorkspaceProvider";
import { AdminOperationsProvider } from "../shared/providers/AdminOperationsProvider";
import { AdminContentProvider } from "../shared/providers/AdminContentProvider";
import { AdminAiProvider } from "../shared/providers/AdminAiProvider";
import { AdminPreviewInternationalization } from "../shared/preview/AdminPreviewInternationalization";
import { AdminPreviewShell } from "./AdminPreviewShell";

export function AdminPreviewEnvironment({
  children,
  controls,
}: {
  children: ReactNode;
  controls: ReactNode;
}) {
  return (
    <AdminPreviewInternationalization>
      <AdminPreviewProvider>
        <WorkspaceEnvironment controls={controls}>{children}</WorkspaceEnvironment>
      </AdminPreviewProvider>
    </AdminPreviewInternationalization>
  );
}

function WorkspaceEnvironment({ children, controls }: { children: ReactNode; controls: ReactNode }) {
  const { resetToken } = useAdminPreview();
  return (
    <AdminWorkspaceProvider key={resetToken}>
      <AdminOperationsProvider>
        <AdminContentProvider>
          <AdminAiProvider>
            <AdminPreviewShell controls={controls}>{children}</AdminPreviewShell>
          </AdminAiProvider>
        </AdminContentProvider>
      </AdminOperationsProvider>
    </AdminWorkspaceProvider>
  );
}
