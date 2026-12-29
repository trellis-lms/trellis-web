"use client";

import { LinkProvider } from "@astryxdesign/core/Link";
import { Theme } from "@astryxdesign/core/theme";
import { QueryClientProvider } from "@tanstack/react-query";
import { Fragment, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
// Side-effect import: registers the auth adapter with the HTTP client before the first request.
import { registerLocalDataCleanup } from "@/entities/auth/auth.session";
import { clearVideoStudyLocalData } from "@/features/learning/learner/video/shared/clearVideoStudyLocalData";
import { useFollowDisabledFeatures } from "@/entities/appConfig/appConfig.queries";
import type { ServerMaintenance } from "@/entities/maintenance/maintenance.server";
import { MaintenanceGate } from "@/features/maintenance/guards/MaintenanceGate";
import { startMockBackend } from "@/mocks/browser";
import dynamic from "next/dynamic";
import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";
import { Link } from "@/i18n/navigation";
import { getQueryClient } from "@/shared/api/queryClient";
import { useThemeMode } from "@/shared/hooks/useThemeMode";
import { useViewerTimeZoneRoot } from "@/shared/hooks/useViewerTimeZoneRoot";
import { restoreTheme } from "@/shared/lib/theme";
import { trellisTheme } from "@/styles/trellis";
import { PageViewTracker } from "./PageViewTracker";

const MOCKING = mockedDomains().size > 0;
const MOCK_AUTH = mockedDomains().has(MOCK_DOMAIN.AUTH);
const MockWorkspaceBoundary = dynamic(() =>
  import("@/features/learning/shared/MockWorkspaceBoundary").then((m) => m.MockWorkspaceBoundary),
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

function FeatureSwitchFollower() {
  useFollowDisabledFeatures();
  return null;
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
  const timeZone = useViewerTimeZoneRoot();
  useLayoutEffect(() => registerLocalDataCleanup(clearVideoStudyLocalData), []);
  useLayoutEffect(restoreTheme, []);
  return (
    <Theme theme={trellisTheme} mode={mode}>
      {/* Every Astryx Button or Link with an `href` goes through next-intl's Link, so it keeps the locale prefix. */}
      <LinkProvider component={Link}>
        <QueryClientProvider client={getQueryClient()}>
          <FeatureSwitchFollower />
          {mockReady ? (
            // The gate reads the real maintenance state, so it wraps the app against a live backend too.
            <MaintenanceGate server={maintenance}>
              {/* Keyed on the zone: once hydrated, a viewer outside the app zone sees every time in theirs. */}
              <Fragment key={timeZone}>
                {MOCK_AUTH ? <MockWorkspaceBoundary>{children}</MockWorkspaceBoundary> : children}
              </Fragment>
              <PageViewTracker />
            </MaintenanceGate>
          ) : null}
        </QueryClientProvider>
      </LinkProvider>
    </Theme>
  );
}
