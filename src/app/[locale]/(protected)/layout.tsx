import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { RequireAuth } from "@/features/auth/guards/RequireAuth";
import { InboxStream } from "@/features/notification/shared/InboxStream";
import { TimeZoneSync } from "../_components/TimeZoneSync";

/** Everything behind sign-in stays out of search results. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <InboxStream />
      <Suspense>
        <RequireAuth>
          <TimeZoneSync />
          {children}
        </RequireAuth>
      </Suspense>
    </>
  );
}
