"use client";

import type { ReactNode } from "react";
import { AdminPreviewProvider } from "../shared/AdminPreviewProvider";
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
        <AdminPreviewShell controls={controls}>{children}</AdminPreviewShell>
      </AdminPreviewProvider>
    </AdminPreviewInternationalization>
  );
}
