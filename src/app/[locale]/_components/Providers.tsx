"use client";

import { LinkProvider } from "@astryxdesign/core/Link";
import { Theme } from "@astryxdesign/core/theme";
import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
// Side-effect import: registers the auth adapter with the HTTP client before the first request.
import { registerLocalDataCleanup } from "@/entities/auth/auth.session";
import { clearVideoStudyLocalData } from "@/features/learning/learner/video/shared/clearVideoStudyLocalData";
import type { ServerMaintenance } from "@/entities/maintenance/maintenance.server";
import { startMockBackend } from "@/mocks/browser";
import dynamic from "next/dynamic";
import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";
import { Link } from "@/i18n/navigation";
import { getQueryClient } from "@/shared/api/queryClient";
import { useThemeMode } from "@/shared/hooks/useThemeMode";
import { trellisTheme } from "@/styles/trellis";
import { PageViewTracker } from "./PageViewTracker";

const MOCKING = mockedDomains().size > 0;
const MOCK_AUTH = mockedDomains().has(MOCK_DOMAIN.AUTH);
const MockWorkspaceBoundary = dynamic(() =>
  import("@/features/learning/shared/MockWorkspaceBoundary").then((m) => m.MockWorkspaceBoundary),
);
const MaintenanceGate = dynamic(() =>
  import("@/features/maintenance/guards/MaintenanceGate").then((module) => module.MaintenanceGate),
);

const MockUserSwitcher = dynamic(
  () => import("./MockUserSwitcher").then((module) => module.MockUserSwitcher),
  { ssr: false },
);

/**
 * Holds the tree back until the mock backend is installed; otherwise the first queries race it
 * and hit the network. Renders immediately when mocking is off (every non-dev environment).
 */
function useMockBackendReady(): boolean {
  const [ready, setReady] = useState(!MOCKING);
  useEffect(() => {
    if (!MOCKING) return;
    let cancelled = false;
    // Fail open: a mock that will not install is a broken dev setup, not a reason for a blank page.
    startMockBackend()
      .catch((error: unknown) => console.error("[mocks] failed to install, continuing without", error))
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return ready;
}

/** Client composition root: everything that needs context or the browser. Kept deliberately small. */
export function Providers({
  children,
  maintenance,
}: {
  children: ReactNode;
  maintenance: ServerMaintenance;
}) {
  const mockReady = useMockBackendReady();
  const mode = useThemeMode();
  useLayoutEffect(() => registerLocalDataCleanup(clearVideoStudyLocalData), []);
  return (
    <Theme theme={trellisTheme} mode={mode}>
      {/* Every Astryx Button or Link with an `href` goes through next-intl's Link, so it keeps the locale prefix. */}
      <LinkProvider component={Link}>
        <QueryClientProvider client={getQueryClient()}>
          {mockReady ? (
            // The gate reads the real maintenance state, so it wraps the app against a live backend too.
            <MaintenanceGate server={maintenance}>
              {MOCK_AUTH ? <MockWorkspaceBoundary>{children}</MockWorkspaceBoundary> : children}
              <PageViewTracker />
            </MaintenanceGate>
          ) : null}
          {MOCK_AUTH && mockReady ? <MockUserSwitcher /> : null}
        </QueryClientProvider>
      </LinkProvider>
    </Theme>
  );
}
