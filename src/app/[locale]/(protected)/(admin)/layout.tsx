import type { ReactNode } from "react";
import { AppShell } from "@/features/shell/AppShell";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";

export default function AdminAreaLayout({ children }: { children: ReactNode }) {
  return <AppShell area={AREA_IDS.ADMIN}>{children}</AppShell>;
}
