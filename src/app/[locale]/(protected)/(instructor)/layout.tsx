import type { ReactNode } from "react";
import { AppShell } from "@/features/shell/AppShell";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";

export default function InstructorLayout({ children }: { children: ReactNode }) {
  return <AppShell area={AREA_IDS.INSTRUCTOR}>{children}</AppShell>;
}
