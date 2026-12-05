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
export function UnifiedMockEnvironment({
  children,
  allowGuest = false,
}: {
  children: ReactNode;
  allowGuest?: boolean;
}) {
  const user = useAuthenticatedUser();
  if (!user && !allowGuest) return null;
  return <Workspace key={user?.id ?? "anonymous-study-pack"}>{children}</Workspace>;
}
