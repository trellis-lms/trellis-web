"use client";

import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";

const Workspace = dynamic(
  () => import("./UnifiedMockWorkspace").then((module) => module.UnifiedMockWorkspace),
  {
    loading: () => <Skeleton className="h-80 w-full rounded-card" />,
  },
);

/** The authenticated layout survives area navigation; logout/account replacement destroys its private state. */
export function UnifiedMockEnvironment({ children }: { children: ReactNode }) {
  const user = useAuthenticatedUser();
  if (!user) return null;
  return <Workspace key={user.id}>{children}</Workspace>;
}
