import type { ReactNode } from "react";
import { AreaSwitchGate } from "@/features/shell/AreaSwitchGate";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { AppFooter } from "./AppFooter";
import { AppHeader } from "./AppHeader";

export function SiteShell({ children }: { children: ReactNode }) {
  // Same rule as the studio layout: the fixture-only screens exist while the auth domain is mocked.
  const isDemo = mockedDomains().has(MOCK_DOMAIN.AUTH);
  return (
    <>
      <AppHeader isDemo={isDemo} />
      <main className="flex flex-1 flex-col bg-canvas">
        <AreaSwitchGate>{children}</AreaSwitchGate>
      </main>
      <AppFooter isDemo={isDemo} />
    </>
  );
}
