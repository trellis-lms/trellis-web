import type { ReactNode } from "react";
import { AppHeader } from "@/app/[locale]/_components/AppHeader";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader isDemo={mockedDomains().has(MOCK_DOMAIN.AUTH)} />
      <main>{children}</main>
    </>
  );
}
