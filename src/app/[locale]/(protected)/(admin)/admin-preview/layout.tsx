import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";
import { AdminPreviewEnvironment } from "@/features/admin/shell/AdminPreviewEnvironment";

/** Sample-data screens: the frame comes from the admin area's layout, this adds the fixtures. */
export default function AdminPreviewLayout({ children }: { children: ReactNode }) {
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) {
    notFound();
  }

  return <AdminPreviewEnvironment>{children}</AdminPreviewEnvironment>;
}
