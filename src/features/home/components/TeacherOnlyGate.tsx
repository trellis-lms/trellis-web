"use client";

import type { ReactNode } from "react";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { StartTeachingAction } from "@/features/teaching/shared/StartTeachingAction";

/**
 * A way into teaching: offered to visitors, who sign in first, and to people who may teach. Someone
 * signed in who does not teach yet is offered to start instead.
 */
export function TeacherOnlyGate({ children }: { children: ReactNode }) {
  const { signedIn } = useSession();
  const { can } = useCan();
  return signedIn && !can(PERMISSIONS.TEACH) ? <StartTeachingAction /> : children;
}
