"use client";

import type { ReactNode } from "react";
import { AdminPreviewProvider, useAdminPreview } from "../shared/AdminPreviewProvider";
import { AdminWorkspaceProvider } from "../shared/AdminWorkspaceProvider";
import { AdminOperationsProvider } from "../shared/AdminOperationsProvider";
import { AdminContentProvider } from "../shared/AdminContentProvider";
import { AdminAiProvider } from "../shared/AdminAiProvider";
import { AdminPreviewInternationalization } from "../shared/AdminPreviewInternationalization";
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
