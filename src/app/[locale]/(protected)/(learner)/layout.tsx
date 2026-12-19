import type { ReactNode } from "react";
import { AppShell } from "@/features/shell/AppShell";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";

/** One frame for every learner screen, so moving between them never redraws the chrome. */
export default function LearnerLayout({ children }: { children: ReactNode }) {
  return <AppShell area={AREA_IDS.LEARNER}>{children}</AppShell>;
}
