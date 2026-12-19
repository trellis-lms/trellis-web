import type { ReactNode } from "react";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { LearnerTimeZoneSync } from "@/features/learning/learner/video/shared/LearnerTimeZoneSync";

/**
 * Video study. The URLs stay under `/video` because the CSP header in `next.config.ts`
 * (`VIDEO_STUDY_PATH_SEGMENT`) matches them.
 */
export default function VideoLayout({ children }: { children: ReactNode }) {
  return (
    <RequirePermission permission={PERMISSIONS.VIDEO_STUDY_USE}>
      <LearnerTimeZoneSync />
      {children}
    </RequirePermission>
  );
}
