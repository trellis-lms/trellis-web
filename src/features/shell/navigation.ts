"use client";

import { useRouter } from "@/i18n/navigation";
import { useWorkspaceNavigation } from "@/features/learning/shared/WorkspaceNavigationContext";

/** Goes through the workspace's unsaved-changes guard when an editor has registered one. */
export function useGuardedNavigate(): (href: string) => void {
  const workspace = useWorkspaceNavigation();
  const router = useRouter();
  return (href) => (workspace ? workspace.navigate(href) : router.push(href));
}
