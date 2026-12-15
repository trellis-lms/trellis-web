import type { ReactNode } from "react";
import { AdminPreviewEnvironment } from "@/features/admin/shell/AdminPreviewEnvironment";
import { LocaleSwitcher } from "../../../_components/LocaleSwitcher";
import { ThemeToggle } from "../../../_components/ThemeToggle";

/**
 * The one screen of the admin preview that talks to the real backend (maintenance mode), so unlike
 * the sibling preview layout it is not hidden when the mock backend is off. The rest of the area is
 * fixture data and stays behind the mock guard.
 */
export default function AdminLiveLayout({ children }: { children: ReactNode }) {
  return (
    <AdminPreviewEnvironment
      controls={
        <>
          <ThemeToggle />
          <LocaleSwitcher isCompact />
        </>
      }
    >
      {children}
    </AdminPreviewEnvironment>
  );
}
