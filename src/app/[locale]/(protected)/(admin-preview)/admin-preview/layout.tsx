import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";
import { AdminPreviewEnvironment } from "@/features/admin/shell/AdminPreviewEnvironment";
import { LocaleSwitcher } from "../../../_components/LocaleSwitcher";
import { ThemeToggle } from "../../../_components/ThemeToggle";

export default function AdminPreviewLayout({ children }: { children: ReactNode }) {
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) {
    notFound();
  }

  return (
    <AdminPreviewEnvironment
      controls={
        <>
          <ThemeToggle />
          <LocaleSwitcher isCompact />
        </>
      }
    >
      {children}
    </AdminPreviewEnvironment>
  );
}
