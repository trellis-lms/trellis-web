import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { RequireAuth } from "@/features/auth/guards/RequireAuth";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { UnifiedMockEnvironment } from "@/features/learning/shared/UnifiedMockEnvironment";

/** Everything behind sign-in stays out of search results. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <RequireAuth>
        {mockedDomains().has(MOCK_DOMAIN.AUTH) ? (
          <UnifiedMockEnvironment>{children}</UnifiedMockEnvironment>
        ) : (
          children
        )}
      </RequireAuth>
    </Suspense>
  );
}
