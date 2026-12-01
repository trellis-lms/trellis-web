import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";
import { LocaleSwitcher } from "../../../_components/LocaleSwitcher";
import { ThemeToggle } from "../../../_components/ThemeToggle";

export default async function AdminPreviewLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "development" && mockedDomains().has(MOCK_DOMAIN.AUTH)) {
    const { AdminPreviewEnvironment } = await import("@/features/admin/shell/AdminPreviewEnvironment");
    return (
      <AdminPreviewEnvironment
        controls={
          <>
            <ThemeToggle />
            <LocaleSwitcher />
          </>
        }
      >
        {children}
      </AdminPreviewEnvironment>
    );
  }

  notFound();
}
