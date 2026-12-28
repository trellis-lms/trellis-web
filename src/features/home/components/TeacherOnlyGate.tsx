"use client";

import type { ReactNode } from "react";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";

/** A way into teaching: offered to visitors, who sign in first, and to people who may teach. */
export function TeacherOnlyGate({ children }: { children: ReactNode }) {
  const { signedIn } = useSession();
  const { can } = useCan();
  return signedIn && !can(PERMISSIONS.TEACH) ? null : children;
}
